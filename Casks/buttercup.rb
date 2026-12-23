# Buttercup ships unsigned, so homebrew/cask will not accept her: that channel
# requires apps to pass Gatekeeper checks. This cask lives in Buttercup's own tap,
# which Homebrew allows but still quarantines, so the first launch asks for
# approval in System Settings → Privacy & Security.
cask "buttercup" do
  arch arm: "arm64", intel: "x64"

  version "6.0.0"
  sha256 arm:   "f2d979b0294a78cb93f0eef8c730b2baa0bfc5623e1b0500d06ac95afc1e899f",
         intel: "d28ed64bef92aa683ea75e6944a06784c9ec5ea0ee9a96dfd200ffca0152baf5"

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
