set "DIR=%~dp0..\"
set "DIR=%DIR:\=\\%"

(
echo Windows Registry Editor Version 5.00
echo.
echo [HKEY_CURRENT_USER\Software\Classes\microdoc-compare]
echo @="URL:MicroDoc Compare Protocol"
echo "URL Protocol"=""
echo.
echo [HKEY_CURRENT_USER\Software\Classes\microdoc-compare\DefaultIcon]
echo @="\"%DIR%microdoccompare.exe\\MicroDocCompare.exe\",0"
echo.
echo [HKEY_CURRENT_USER\Software\Classes\microdoc-compare\shell\open\command]
echo @="\"%DIR%microdoccompare.exe\\MicroDocCompare.exe\" \"%%1\""
) > MicroDocCompareRegister.reg

reg import MicroDocCompareRegister.reg

pause