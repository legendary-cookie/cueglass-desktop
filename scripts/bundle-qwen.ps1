param([string]$Destination = (Join-Path $PSScriptRoot '..\bundled\qwen'),[string]$RuntimeZip,[string]$ModelFile,[string]$LicenseFile)
$ErrorActionPreference='Stop'
$destinationPath=[IO.Path]::GetFullPath($Destination)
New-Item -ItemType Directory -Force -Path $destinationPath | Out-Null
$downloads=Join-Path $destinationPath '_downloads'
New-Item -ItemType Directory -Force -Path $downloads | Out-Null
$runtimeUrl='https://github.com/CrispStrobe/CrispASR/releases/download/v0.8.55/crispasr-windows-x86_64-cpu.zip'
$runtimeHash='f3b9643b7874e66cd366cda81d37d101677f18ab6e3a3255ff65dae19a439740'
$catalog=Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\src\speech-catalog.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$models=@($catalog | Where-Object {$_.id -eq 'qwen3-asr-0.6b-q4_k'})
if($models.Count -ne 1){throw 'The curated Qwen model entry is required.'}
$model=$models[0]
if($model.file -ne 'qwen3-asr-0.6b-q4_k.gguf' -or $model.url -ne 'https://huggingface.co/cstr/qwen3-asr-0.6b-GGUF/resolve/58bd3202f835f46b24b17142cb503b0860c737a5/qwen3-asr-0.6b-q4_k.gguf' -or $model.sha256 -ne 'f63771c02dfa486d9399d41ab6ab8cd2d8ca24e077cd32130ea1f67f4fd8dade' -or $model.bytes -ne 631026336){throw 'Unexpected model source.'}
function Get-Verified([string]$Url,[string]$Path,[string]$Hash,[string]$LocalFile) {
 if($LocalFile){$source=[IO.Path]::GetFullPath($LocalFile)}else{$source=$Path;if(!(Test-Path -LiteralPath $source)){Invoke-WebRequest -Uri $Url -OutFile $source}}
 if((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant() -ne $Hash){throw 'Artifact checksum mismatch. File will not be executed or packaged.'}
 if($source -ne $Path){Copy-Item -LiteralPath $source -Destination $Path}
}
$archive=Join-Path $downloads 'crispasr-windows-x86_64-cpu.zip'
Get-Verified $runtimeUrl $archive $runtimeHash $RuntimeZip
$extracted=Join-Path $downloads 'runtime'
if(Test-Path -LiteralPath $extracted){Remove-Item -LiteralPath $extracted -Recurse -Force}
Expand-Archive -LiteralPath $archive -DestinationPath $extracted
$runtime=Join-Path $extracted 'crispasr-windows-x86_64-cpu'
foreach($name in @('crispasr.exe','openblas.dll')){Copy-Item -LiteralPath (Join-Path $runtime $name) -Destination $destinationPath}
Copy-Item -LiteralPath (Join-Path $runtime 'LICENSE') -Destination (Join-Path $destinationPath 'LICENSE-CrispASR.txt')
Copy-Item -LiteralPath (Join-Path $runtime 'THIRD_PARTY_NOTICES.txt') -Destination (Join-Path $destinationPath 'THIRD_PARTY_NOTICES-CrispASR.txt')
$path=Join-Path $destinationPath $model.file
$stagedModel=Join-Path $downloads $model.file
Get-Verified $model.url $stagedModel $model.sha256 $ModelFile
if((Get-Item -LiteralPath $stagedModel).Length -ne $model.bytes){throw 'Model size mismatch.'}
Copy-Item -LiteralPath $stagedModel -Destination $path
if((Get-Item -LiteralPath $path).Length -ne $model.bytes){throw 'Model size mismatch.'}
$licenseOut=Join-Path $destinationPath 'LICENSE-Qwen3-ASR.txt'
if($LicenseFile){if((Get-Content -LiteralPath $LicenseFile -Raw) -notmatch 'Apache License\s+Version 2\.0, January 2004'){throw 'LicenseFile is not the Apache-2.0 text.'};Copy-Item -LiteralPath $LicenseFile -Destination $licenseOut}else{Invoke-WebRequest 'https://www.apache.org/licenses/LICENSE-2.0.txt' -OutFile $licenseOut}
Remove-Item -LiteralPath (Join-Path $downloads $model.file) -Force
@{runtimeVersion='0.8.55';runtimeSource=$runtimeUrl;runtimeArchiveSHA256=$runtimeHash;defaultModel=$model.id;models=$models;modelBytes=$model.bytes;licenses=@('MIT','Apache-2.0');files=@(Get-ChildItem -LiteralPath $destinationPath -File | Where-Object {$_.Name -ne 'manifest.json'} | ForEach-Object {@{name=$_.Name;bytes=$_.Length;sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}})} | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $destinationPath 'manifest.json') -Encoding UTF8
Write-Output 'Verified CrispASR CPU runtime and Qwen3-ASR model are ready.'
