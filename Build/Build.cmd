@echo off
setlocal

CD /d "%~dp0"
CD ..

echo Removing publish folder...
if exist "microdoc.exe" rmdir /s /q "microdoc.exe"

echo Building application...
dotnet publish "MicroDoc\MicroDoc.csproj" -c Release -o "microdoc.exe" ^
    || (echo ERROR: Publish MicroDoc Server failed. & pause & exit /b 1)

echo Building MicroDocCompare Utility...
dotnet publish "MicroDocCompare\MicroDocCompare.csproj" -c Debug -o "microdoccompare.exe" ^
    || (echo ERROR: Publish MicroDocCompare Utility failed. & pause & exit /b 1)

endlocal