const { execFile } = require('node:child_process');

/**
 * Whether a developer signed the Mac program at `executable`. macOS installs an
 * update only into an app that is signed, and only one from the same developer.
 *
 * The question is who signed it, not whether it has a signature: every program
 * for Apple silicon has one, if only from the linker that built it. codesign
 * names the developer's team, or says that it is not set. When it has no answer
 * the copy counts as unsigned, because telling you about an update that would
 * have installed does no harm, and trying one that cannot install fails unseen.
 */
function isSignedByDeveloper(executable, run = execFile) {
  return new Promise((resolve) => {
    run('/usr/bin/codesign', ['-dv', executable], { timeout: 10_000 }, (error, _stdout, stderr) => {
      resolve(!error && /^TeamIdentifier=(?!not set$)./m.test(stderr));
    });
  });
}

module.exports = { isSignedByDeveloper };
