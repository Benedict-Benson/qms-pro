$file = "pages/suppliers/index.vue"
$c = Get-Content $file -Raw -Encoding UTF8
$c = $c -replace 'â€"', '—'
$c = $c -replace 'âš ', '?'
$c = $c -replace 'â€œ', '"'
$c = $c -replace 'â€', '"'
$c = $c -replace 'Â·', '·'
$c = $c -replace 'â†'', '?'
$c = $c -replace 'âœ"', '?'
$c = $c -replace 'âœ—', '?'
Set-Content $file $c -Encoding UTF8 -NoNewline
Write-Host "Done!"
