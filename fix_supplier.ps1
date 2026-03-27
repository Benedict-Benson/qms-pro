$file = "pages/suppliers/index.vue"
$c = Get-Content $file -Raw -Encoding UTF8
$c = $c -replace 'function openCreate\(\) \{[\r\n\s]+Object\.assign\(form, \{[\r\n\s]+id: \x27\x27,', "function openCreate() {`r`n  const year = new Date().getFullYear()`r`n  const rand = String(Math.floor(Math.random() * 9000) + 1000)`r`n  Object.assign(form, {`r`n    id: ``SUP-`${year}-`${rand}``,"
Set-Content $file $c -Encoding UTF8 -NoNewline
Write-Host "Done!"
