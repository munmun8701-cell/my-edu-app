# 見やすさ・読み上げキット 一括追加ツール（むん先生の学習クエスト）2026.12  v1.1
# ・書きかえる前のファイルは、my-edu-app のとなりの「_access_backup_日時」フォルダにコピーします（GitHubには入りません）
# アプリのフォルダの中にある .html に、次の1行を </body> の直前に入れます。
#   <script src="/mun-access.js"></script>
# ・mun-link.js が入っているファイルは、そのままにします（mun-link.js が自動で読みこむため）
# ・すでに mun-access.js が入っているファイルも、そのままにします（何回実行しても大丈夫）
# ・学習ガイド（guide）や、トップページなどのフォルダの外のページは、さわりません
# ・文字コード（UTF-8）や改行はそのまま。1行を足すだけで、ほかは変えません
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$folders = @('1nennseisannsuu', '1nennseiyougakusyuugame', '3nennseisannsuu', '4nennseisannsuu', '4nenn', '5nenseisannsuu', '5nennseisannsuu', '6nennseisannsuu',
             'sienngaxtukyuu', 'kokugo', 'syakai', 'tyuugakuseieigo', 'tanosikugakusyuusiyou', 'kurasuyou', 'kakari', 'koinn', 'lab', 'yoteityou', 'sennseiyou')
$tag = '<script src="/mun-access.js"></script>'
$strict = New-Object System.Text.UTF8Encoding($false, $true)
$added = 0; $skipped = 0; $errors = 0
$backup = Join-Path (Split-Path -Parent $root) ('_access_backup_' + (Get-Date -Format 'yyyyMMdd_HHmmss'))

Write-Host ''
Write-Host '=== 見やすさ・読み上げキット 一括追加ツール ===' -ForegroundColor Cyan
Write-Host ('作業する場所: ' + $root)
if (-not (Test-Path (Join-Path $root 'index.html')) -or -not (Test-Path (Join-Path $root 'mun-access.js'))) {
  Write-Host 'このツールは、トップページの index.html と mun-access.js と同じ場所に置いて実行してください。' -ForegroundColor Red
  Read-Host 'Enterキーで終了'; exit 1
}
function Add-Tag([string]$file, [string]$name) {
  try {
    $bytes = [System.IO.File]::ReadAllBytes($file)
    $bom = ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF)
    try { $text = $strict.GetString($bytes) } catch { Write-Host ('  × ' + $name + ' : 文字コードが UTF-8 ではないので、さわりませんでした') -ForegroundColor Red; $script:errors++; return }
    if ($text.Length -gt 0 -and $text[0] -eq [char]0xFEFF) { $text = $text.Substring(1) }
    if ($text -match 'mun-link\.js' -or $text -match 'mun-access\.js') { $script:skipped++; return }
    if ($text -notmatch '(?i)<body|<html') { $script:skipped++; return }   # ページの部品（かけら）は、さわらない
    $nl = "`n"; if ($text.Contains("`r`n")) { $nl = "`r`n" }
    # プログラム（script）やコメントの中にある </body> は数えない（アプリをこわさないため）
    $clean = [regex]::Replace($text, '(?is)<script\b.*?</script>|<!--.*?-->', { param($m) ' ' * $m.Value.Length })
    $i = $clean.LastIndexOf('</body>', [System.StringComparison]::OrdinalIgnoreCase)
    if ($i -ge 0) { $text = $text.Insert($i, $tag + $nl) } else { $text = $text + $nl + $tag + $nl }
    $bk = Join-Path $backup $name; $bd = Split-Path -Parent $bk
    if (-not (Test-Path -LiteralPath $bd)) { New-Item -ItemType Directory -Path $bd -Force | Out-Null }
    [System.IO.File]::WriteAllBytes($bk, $bytes)                          # もとのファイルを、そのままコピー
    [System.IO.File]::WriteAllText($file, $text, (New-Object System.Text.UTF8Encoding($bom)))
    Write-Host ('  ○ ' + $name + ' : 追加しました') -ForegroundColor Green; $script:added++
  } catch { Write-Host ('  × ' + $name + ' : ' + $_.Exception.Message) -ForegroundColor Red; $script:errors++ }
}
foreach ($f in $folders) {
  $dir = Join-Path $root $f
  if (-not (Test-Path $dir)) { Write-Host ('（' + $f + ' フォルダがないので、とばします）') -ForegroundColor DarkGray; continue }
  Write-Host ''
  Write-Host ('[' + $f + ']') -ForegroundColor Yellow
  foreach ($h in (Get-ChildItem -LiteralPath $dir -Recurse -File -Include '*.html', '*.htm' | Where-Object { $_.FullName -notmatch '\\node_modules\\' } | Sort-Object FullName)) {
    Add-Tag $h.FullName ($h.FullName.Substring($root.Length + 1))
  }
}
# 対象外のフォルダに .html があれば、知らせるだけ（さわりません）
$other = Get-ChildItem -LiteralPath $root -Directory | Where-Object { $folders -notcontains $_.Name -and $_.Name -notmatch '^(\.|guide$|node_modules$)' -and (Get-ChildItem -LiteralPath $_.FullName -Recurse -File -Include '*.html' -ErrorAction SilentlyContinue | Select-Object -First 1) }
if ($other) { Write-Host ''; Write-Host ('（対象にしていないフォルダ: ' + (($other | ForEach-Object { $_.Name }) -join ', ') + '  … 入れたいときは、このツールの $folders に名前を足してください）') -ForegroundColor DarkGray }
Write-Host ''
Write-Host ('おわり！  追加: ' + $added + ' こ ／ さわらなかった（入っている・部品）: ' + $skipped + ' こ ／ できなかった: ' + $errors + ' こ') -ForegroundColor Cyan
if ($added -gt 0) { Write-Host ('書きかえる前のファイル: ' + $backup) -ForegroundColor DarkGray }
Write-Host 'このあと、いつも通り GitHub にアップロードしてください。'
Read-Host 'Enterキーで終了'
