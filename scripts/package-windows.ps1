$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Website build failed.' }

$version = (Get-Content 'package.json' -Raw | ConvertFrom-Json).version
$name = "autora-activity-simulator-$version-win-x64"
$output = Join-Path (Get-Location) 'release'
$staging = Join-Path $output $name

if (Test-Path $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
New-Item -ItemType Directory -Path $staging -Force | Out-Null

& dotnet publish 'launcher\ActivitySimulator.csproj' --configuration Release --runtime win-x64 --self-contained true --output $staging "-p:Version=$version"
if ($LASTEXITCODE -ne 0) { throw 'Launcher publish failed. Install the .NET 10 SDK and ensure NuGet is reachable.' }

Copy-Item 'packaging\README.txt' (Join-Path $staging 'README.txt')
$archive = Join-Path $output "$name.zip"
Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $archive -Force
Write-Host "Portable download created: $archive"
