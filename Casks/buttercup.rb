# Buttercup ships unsigned, so homebrew/cask will not accept her: that channel
# requires apps to pass Gatekeeper checks. This cask lives in Buttercup's own tap,
# which Homebrew allows but still quarantines, so the first launch asks for
# approval in System Settings → Privacy & Security.
cask "buttercup" do
  arch arm: "arm64", intel: "x64"

  version "6.3.0"
  sha256 arm:   "9816d710ffc700883ef405bd87d2a7eb70f37954c16eea2cfd6ef24caa8cb71e",
         intel: "970d51568593343a9d455810b8a380532041c3d1ecd1d1460386b11768036265"

  url "https://github.com/slayyyyer/buttercup/releases/download/v#{version}/Buttercup-#{version}-mac-#{arch}.dmg"
  name "Buttercup"
  desc "Desktop companion for Claude Code, Gemini CLI, Cursor, and Freebuff"
  homepage "https://github.com/slayyyyer/buttercup"

  # macOS lets only signed apps update themselves, so while Buttercup's builds are
  # unsigned, new versions come from Homebrew. Declare `auto_updates true` once
  # they are signed, not before. Electron 45 requires macOS 13.
  depends_on macos: :ventura

  app "Buttercup.app"

  # Up to 5.0.0 her files were called buffy.
  zap trash: [
    "~/.buffy",
    "~/.buttercup",
    "~/Library/Application Support/buffy",
    "~/Library/Application Support/buttercup",
    "~/Library/Caches/com.slayyyyer.buffy",
    "~/Library/Caches/com.slayyyyer.buttercup",
    "~/Library/Preferences/com.slayyyyer.buffy.plist",
    "~/Library/Preferences/com.slayyyyer.buttercup.plist",
  ]
end
