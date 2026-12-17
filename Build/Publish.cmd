@echo off
setlocal

CD /d "%~dp0"
CD ..

echo Removing publish folders...
if exist "microdoc.exe" rmdir /s /q "microdoc.exe"
if exist "microdoccompare.exe" rmdir /s /q "microdoccompare.exe"

echo Publishing application...
dotnet publish "MicroDoc\MicroDoc.csproj" -c Release -o "microdoc.exe" ^
    || (echo ERROR: Publish MicroDoc Server failed. & pause & exit /b 1)

echo Publishing MicroDocCompare Utility...
dotnet publish "MicroDocCompare\MicroDocCompare.csproj" -c Debug -o "microdoccompare.exe" ^
    || (echo ERROR: Publish MicroDocCompare Utility failed. & pause & exit /b 1)

echo Creating ZIP archive...
powershell -NoProfile -Command ^
    "Compress-Archive -Path 'microdoc.exe','microdoccompare.exe','Deploy',"^
    "'microdoc.doc','book.doc','renovation.doc','training.doc' -DestinationPath 'microdoc.zip' -Force" ^
    || (echo ERROR: ZIP creation failed. & pause & exit /b 1)

echo. & echo Done: microdoc.zip & pause

endlocal