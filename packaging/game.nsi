Unicode True
!include "MUI2.nsh"
Name "Schrittstadt"
OutFile "..\release\Schrittstadt-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Schrittstadt"
RequestExecutionLevel user
Icon "..\packaging\icon.ico"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"
Section
  SetOutPath "$INSTDIR"
  File /r "..\build\out\Schrittstadt\*.*"
  CreateShortcut "$DESKTOP\Schrittstadt.lnk" "$INSTDIR\Schrittstadt.exe"
  CreateShortcut "$SMPROGRAMS\Schrittstadt.lnk" "$INSTDIR\Schrittstadt.exe"
  WriteUninstaller "$INSTDIR\Deinstallieren.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Schrittstadt" "DisplayName" "Schrittstadt"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Schrittstadt" "UninstallString" '"$INSTDIR\Deinstallieren.exe"'
  IfSilent done
  Exec '"$INSTDIR\Schrittstadt.exe"'
  done:
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\Schrittstadt.lnk"
  Delete "$SMPROGRAMS\Schrittstadt.lnk"
  Delete "$INSTDIR\Schrittstadt.exe"
  RMDir /r "$INSTDIR\_internal"
  Delete "$INSTDIR\Deinstallieren.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Schrittstadt"
SectionEnd
