# Buttercup ships unsigned, so homebrew/cask will not accept her: that channel
# requires apps to pass Gatekeeper checks. This cask lives in Buttercup's own tap,
# which Homebrew allows but still quarantines, so the first launch asks for
# approval in System Settings → Privacy & Security.
cask "buttercup" do
  arch arm: "arm64", intel: "x64"

  version "5.0.0"
  sha256 arm:   "84ea8299228c14f19e0b6534aa153fcd647d3bbf662baa232834819d845c74d4",
         intel: "16c7c06001cfbcc2d875afd892cfeee9e7763c3f357b35435bf3fc2510d38375"

  url "https://github.com/slayyyyer/buttercup/releases/download/v#{version}/Buffy-#{version}-mac-#{arch}.dmg"
  name "Buttercup"
  desc "Desktop companion for Claude Code, Gemini CLI, Cursor, and Freebuff"
  homepage "https://github.com/slayyyyer/buttercup"

  # Electron 45 requires macOS 13, and Buttercup updates herself through
  # electron-updater, so Homebrew leaves later versions to the app.
  auto_updates true
  depends_on macos: :ventura

  app "Buffy.app"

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
