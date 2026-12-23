# Up to 5.0.0 she was installed in a folder called Buffy. An update goes to the
# folder of the version it replaces, and electron-builder's own script makes sure
# that the name of the program is in there: that would be ...\Buffy\Buttercup.
# So a folder with her old name gets the new one. The old version still finds its
# own folder and removes it, because that is what the registry says.

!include LogicLib.nsh
!include FileFunc.nsh

!ifndef BUILD_UNINSTALLER
  Function renameOldFolder
    ${GetFileName} "$INSTDIR" $R0
    ${If} $R0 == "Buffy"
      ${GetParent} "$INSTDIR" $R0
      StrCpy $INSTDIR "$R0\${APP_FILENAME}"
    ${EndIf}
  FunctionEnd

  # A silent installation shows no pages.
  !macro customInit
    Call renameOldFolder
  !macroend

  # The page that asks who to install her for reads the old folder again when you
  # leave it, and the next page shows the folder.
  !macro customWelcomePage
    !define MUI_PAGE_CUSTOMFUNCTION_LEAVE renameOldFolder
  !macroend

  # An update skips that next page, and so does the first one when it runs as
  # administrator. This page shows nothing, and comes right before the files.
  !macro customPageAfterChangeDir
    Page custom renameOldFolder
  !macroend
!endif
