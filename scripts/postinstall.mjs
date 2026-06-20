import { execSync } from 'child_process';

/**
 * Checks if git is installed on the system
 * @returns {boolean} True if git is installed, false otherwise
 */
function isGitInstalled() {
  try {
    execSync('git --version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Installs lefthook if git is available
 */
function installLefthook() {
  if (!isGitInstalled()) {
    console.warn(
      'postinstall warn Git is not installed. Skipping lefthook installation.',
    );
    return;
  }

  try {
    console.log('Installing lefthook...');
    execSync('npm exec lefthook install', { stdio: 'inherit' });
    console.log('✓ Lefthook installed successfully');
  } catch (error) {
    console.error('Failed to install lefthook:', error.message);
    process.exit(1);
  }
}

installLefthook();
