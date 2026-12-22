# Buffy ships unsigned, so homebrew/cask will not accept her: that channel
# requires apps to pass Gatekeeper checks. This cask lives in Buffy's own tap,
# which Homebrew allows but still quarantines, so the first launch asks for
# approval in System Settings → Privacy & Security.
cask "buffy" do
  arch arm: "arm64", intel: "x64"

  version "5.0.0"
  sha256 arm:   "84ea8299228c14f19e0b6534aa153fcd647d3bbf662baa232834819d845c74d4",
         intel: "16c7c06001cfbcc2d875afd892cfeee9e7763c3f357b35435bf3fc2510d38375"

  url "https://github.com/slayyyyer/buttercup/releases/download/v#{version}/Buffy-#{version}-mac-#{arch}.dmg"
  name "Buffy"
  desc "Desktop companion for Claude Code, Gemini CLI, Cursor, and Freebuff"
  homepage "https://github.com/slayyyyer/buttercup"

  # macOS lets only signed apps update themselves, so while Buffy's builds are
  # unsigned, new versions come from Homebrew. Declare `auto_updates true` once
  # they are signed, not before. Electron 45 requires macOS 13.
  depends_on macos: :ventura

  app "Buffy.app"

  zap trash: [
    "~/.buffy",
    "~/Library/Application Support/Buffy",
    "~/Library/Caches/com.slayyyyer.buffy",
    "~/Library/Preferences/com.slayyyyer.buffy.plist",
  ]
end
