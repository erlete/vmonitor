import * as fsSync from 'node:fs';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { convertBytes, convertMs, withFormat } from '@/lib/conversion';
import { Injectable, Logger } from '@nestjs/common';
import * as tar from 'tar';
import { REPOSITORY_ARCHIVE_LIMITS } from '../constants/repository-archive-limits.constants';

import AdmZip = require('adm-zip');

/**
 * Error thrown when archive limits are exceeded. Used only within this file
 * (thrown and caught during extraction), so it is intentionally not exported.
 */
class ArchiveLimitExceededError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ArchiveLimitExceededError';
  }
}

/**
 * Service for downloading and extracting repository archives.
 *
 * Enforces safety and size limits during extraction.
 */
@Injectable()
export class RepositoryArchiveService {
  private readonly logger = new Logger(RepositoryArchiveService.name);

  /**
   * Downloads a repository archive from GitHub.
   *
   * @param url - The archive URL (from GitHub API)
   * @param token - GitHub access token for authentication
   * @param outputPath - Where to save the downloaded archive
   * @returns Path to the downloaded archive
   */
  async downloadArchive(
    url: string,
    token: string,
    outputPath: string,
  ): Promise<string> {
    this.logger.debug(`Downloading archive from ${url} to ${outputPath}`);

    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
    }, REPOSITORY_ARCHIVE_LIMITS.maxExtractionTimeMs);

    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          `Failed to download archive: ${response.status} ${response.statusText}`,
        );
      }

      const contentLength = response.headers.get('content-length');
      if (contentLength) {
        const size = parseInt(contentLength, 10);
        if (size > REPOSITORY_ARCHIVE_LIMITS.maxArchiveBytes) {
          throw new ArchiveLimitExceededError(
            `Archive size ${size} exceeds limit ${REPOSITORY_ARCHIVE_LIMITS.maxArchiveBytes}`,
          );
        }
      }

      // Ensure output directory exists:
      await fs.mkdir(path.dirname(outputPath), { recursive: true });

      // Stream to file:
      const fileStream = fsSync.createWriteStream(outputPath);

      if (!response.body) throw new Error('Response body is null');

      await pipeline(Readable.fromWeb(response.body as any), fileStream);

      // Verify downloaded size
      const stats = await fs.stat(outputPath);
      if (stats.size > REPOSITORY_ARCHIVE_LIMITS.maxArchiveBytes) {
        await fs.unlink(outputPath);
        throw new ArchiveLimitExceededError(
          `Downloaded archive size ${stats.size} exceeds limit ${REPOSITORY_ARCHIVE_LIMITS.maxArchiveBytes}`,
        );
      }

      this.logger.log(
        `Archive downloaded successfully: ${outputPath} (${stats.size} bytes)`,
      );

      return outputPath;
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Extracts an archive with safety checks.
   *
   * @remarks
   * Supports both ZIP (GitHub zipball) and TAR.GZ formats.
   * GitHub archives have a top-level directory (e.g., owner-repo-sha/) which is stripped.
   * Rejects:
   * - Path traversal attempts (.., absolute paths)
   * - Symlinks (skipped for security)
   * - Archives exceeding file count or total size limits
   *
   * @param {string} archivePath - Path to the archive file
   * @param {string} extractTo - Directory to extract into
   * @returns Object with extraction stats
   */
  async extractArchive(
    archivePath: string,
    extractTo: string,
  ): Promise<{ fileCount: number; totalSize: number }> {
    this.logger.debug(`Extracting ${archivePath} to ${extractTo}`);
    const startTime = Date.now();

    await fs.mkdir(extractTo, { recursive: true });
    const ext = path.extname(archivePath).toLowerCase();

    if (ext === '.zip') {
      return this.extractZip(archivePath, extractTo, startTime);
    } else if (ext === '.gz' || archivePath.endsWith('.tar.gz')) {
      return this.extractTarGz(archivePath, extractTo, startTime);
    } else {
      throw new Error(`Unsupported archive format: ${ext}`);
    }
  }

  /**
   * Extracts a ZIP archive (GitHub zipball format).
   */
  private async extractZip(
    archivePath: string,
    extractTo: string,
    startTime: number,
  ): Promise<{ fileCount: number; totalSize: number }> {
    this.logger.debug(`Extracting ZIP archive: ${archivePath}`);

    const zip = new AdmZip(archivePath);
    const entries = zip.getEntries();

    let fileCount = 0;
    let totalSize = 0;

    // Find the top-level directory (GitHub archives have one):
    let topLevelDir: null | string = null;
    for (const entry of entries) {
      const parts = entry.entryName.split('/');
      if (parts.length > 1 && !topLevelDir) {
        topLevelDir = parts[0] + '/';
        break;
      }
    }

    for (const entry of entries) {
      // Check timeout:
      this.checkLimits(fileCount, totalSize, startTime);

      // Skip symlinks for security (check Unix file attributes):
      if (entry.header && (entry.header.attr & 0o120000) === 0o120000) continue;

      // Strip top-level directory:
      let relativePath = entry.entryName;
      if (topLevelDir && relativePath.startsWith(topLevelDir)) {
        relativePath = relativePath.slice(topLevelDir.length);
      }

      // Skip empty paths (the top-level directory itself):
      if (!relativePath) continue;

      // Check for path traversal:
      if (this.hasPathTraversal(relativePath)) continue;

      const targetPath = path.join(extractTo, relativePath);

      if (entry.isDirectory) {
        await fs.mkdir(targetPath, { recursive: true });
      } else {
        // Ensure parent directory exists:
        await fs.mkdir(path.dirname(targetPath), { recursive: true });

        // Extract file:
        const content = entry.getData();
        await fs.writeFile(targetPath, content);

        fileCount++;
        totalSize += content.length;

        // Check limits:
        this.checkLimits(fileCount, totalSize, startTime);
      }
    }

    this.logger.log(
      `ZIP extracted with ${fileCount} files (${withFormat(convertBytes(totalSize))}) in ${withFormat(convertMs(Date.now() - startTime))}`,
    );

    return { fileCount, totalSize };
  }

  /**
   * Extracts a TAR.GZ archive (GitHub tarball format).
   */
  private async extractTarGz(
    archivePath: string,
    extractTo: string,
    startTime: number,
  ): Promise<{ fileCount: number; totalSize: number }> {
    this.logger.debug(`Extracting TAR.GZ archive: ${archivePath}`);

    let fileCount = 0;
    let totalSize = 0;

    await tar.extract({
      cwd: extractTo,
      file: archivePath,
      filter: (filePath, entry) => {
        // Check timeout:
        this.checkLimits(fileCount, totalSize, startTime);

        // Skip symlinks:
        if (
          'type' in entry &&
          (entry.type === 'SymbolicLink' || entry.type === 'Link')
        )
          return false;

        // Check for path traversal:
        if (this.hasPathTraversal(filePath)) return false;

        return true;
      },
      onentry: (entry) => {
        if ('type' in entry && entry.type === 'File') {
          fileCount++;
          totalSize += entry.size;

          // Check limits:
          this.checkLimits(fileCount, totalSize, startTime);
        }
      },
      strip: 1,
    });

    this.logger.log(
      `TAR.GZ extracted: ${fileCount} files (${withFormat(convertBytes(totalSize))}) in ${withFormat(convertMs(Date.now() - startTime))}`,
    );

    return { fileCount, totalSize };
  }

  /**
   * Checks if extraction limits have been exceeded.
   *
   * @param {number} fileCount - Current file count
   * @param {number} totalSize - Current total size in bytes
   * @param {number} startTime - Extraction start time in milliseconds
   * @throws {ArchiveLimitExceededError} If any limit is exceeded
   * @returns {void}
   */
  private checkLimits(
    fileCount: number,
    totalSize: number,
    startTime: number,
  ): void {
    if (fileCount > REPOSITORY_ARCHIVE_LIMITS.maxFileCount) {
      throw new ArchiveLimitExceededError(
        `File count ${fileCount} exceeds limit ${REPOSITORY_ARCHIVE_LIMITS.maxFileCount}`,
      );
    }

    if (totalSize > REPOSITORY_ARCHIVE_LIMITS.maxExtractedBytes) {
      throw new ArchiveLimitExceededError(
        `Extracted size ${totalSize} exceeds limit ${REPOSITORY_ARCHIVE_LIMITS.maxExtractedBytes}`,
      );
    }

    const elapsed = Date.now() - startTime;
    if (elapsed > REPOSITORY_ARCHIVE_LIMITS.maxExtractionTimeMs) {
      throw new ArchiveLimitExceededError(
        `Extraction time ${elapsed}ms exceeds limit ${REPOSITORY_ARCHIVE_LIMITS.maxExtractionTimeMs}`,
      );
    }
  }

  /**
   * Checks for path traversal attempts.
   *
   * @param {string} filePath - Path to check
   * @returns {boolean} True if path traversal is detected
   */
  private hasPathTraversal(filePath: string): boolean {
    const normalized = path.normalize(filePath);
    return normalized.includes('..') || path.isAbsolute(normalized);
  }

  /**
   * Recursively deletes a directory.
   *
   * @param {string} dirPath - Directory to delete
   * @returns {Promise<void>}
   */
  async cleanup(dirPath: string): Promise<void> {
    try {
      this.logger.debug(`Cleaning up directory: ${dirPath}`);
      await fs.rm(dirPath, { force: true, recursive: true });
      this.logger.debug(`Cleaned up directory: ${dirPath}`);
    } catch (error) {
      this.logger.error(
        `Failed to cleanup ${dirPath}: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
