param(
    [string]$DbHost = "127.0.0.1",
    [int]$DbPort = 5432,
    [string]$DbUser = "postgres",
    [string]$DbName = "app_db",
    [string]$EnvPath = (Join-Path $PSScriptRoot "..\.env"),
    [switch]$SkipInstall,
    [switch]$SkipDbCheck,
    [switch]$SkipTelegramCheck,
    [switch]$SkipMigration,
    [switch]$SkipSeed,
    [switch]$NoDev
)

$ErrorActionPreference = "Stop"
$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).ProviderPath
$EnvPath = [System.IO.Path]::GetFullPath($EnvPath)

function Read-Secret {
    param([string]$Prompt)
    $secure = Read-Host -Prompt $Prompt -AsSecureString
    $pointer = [IntPtr]::Zero
    try {
        $pointer = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
        return [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        if ($pointer -ne [IntPtr]::Zero) {
            [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        }
    }
}

function Read-Value {
    param([string]$Prompt, [string]$DefaultValue)
    $answer = Read-Host -Prompt ("{0} [{1}]" -f $Prompt, $DefaultValue)
    if ([string]::IsNullOrWhiteSpace($answer)) { return $DefaultValue }
    return $answer.Trim()
}

function Get-EnvMap {
    param([string]$Path)
    $map = @{}
    if (Test-Path -LiteralPath $Path) {
        foreach ($line in [System.IO.File]::ReadAllLines($Path)) {
            if ($line -match '^\s*#') { continue }
            $index = $line.IndexOf('=')
            if ($index -le 0) { continue }
            $key = $line.Substring(0, $index).Trim()
            if (-not $map.ContainsKey($key)) {
                $map[$key] = $line.Substring($index + 1).Trim()
            }
        }
    }
    return $map
}

function Test-ProcessResult {
    param([string]$Step)
    if ($LASTEXITCODE -ne 0) {
        throw ("Ошибка на этапе: {0}. Код: {1}" -f $Step, $LASTEXITCODE)
    }
}

Write-Host "=== ЗооКрым: локальный запуск ===" -ForegroundColor Green
Write-Host "Секреты не выводятся на экран и не попадают в архив проекта."

$existing = Get-EnvMap -Path $EnvPath
$managed = @("DATABASE_URL", "ADMIN_PASSWORD", "NEXT_PUBLIC_SITE_URL", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID")

if ($env:ZK_DB_PASSWORD) {
    $dbPassword = $env:ZK_DB_PASSWORD
} else {
    $dbPassword = Read-Secret ("Пароль PostgreSQL для пользователя {0}" -f $DbUser)
}
if ([string]::IsNullOrEmpty($dbPassword)) {
    throw "Пароль PostgreSQL не может быть пустым."
}

if ($env:ZK_TELEGRAM_TOKEN) {
    $telegramToken = $env:ZK_TELEGRAM_TOKEN
} else {
    $telegramToken = Read-Secret "Telegram Bot API token от @BotFather (Enter - без уведомлений)"
}

if ($env:ZK_TELEGRAM_CHAT_ID) {
    $telegramChatId = $env:ZK_TELEGRAM_CHAT_ID
} else {
    $telegramChatId = Read-Value "Telegram chat ID для заказов (Enter - заполнить позже)" ""
}

if ($env:ZK_ADMIN_PASSWORD) {
    $adminPassword = $env:ZK_ADMIN_PASSWORD
} else {
    $adminInput = Read-Secret "Пароль админки (Enter - оставить текущий или сгенерировать)"
    if (-not [string]::IsNullOrEmpty($adminInput)) {
        $adminPassword = $adminInput
    } elseif ($existing.ContainsKey("ADMIN_PASSWORD") -and $existing["ADMIN_PASSWORD"].Length -ge 8) {
        $adminPassword = $existing["ADMIN_PASSWORD"]
    } else {
        $bytes = New-Object byte[] 18
        $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $generator.GetBytes($bytes)
        }
        finally {
            $generator.Dispose()
        }
        $adminPassword = [Convert]::ToBase64String($bytes).Replace("+", "-").Replace("/", "_").TrimEnd("=")
        Write-Host ("Сгенерирован пароль администратора: {0}" -f $adminPassword) -ForegroundColor Yellow
        Write-Host "Сохраните его: логин admin, пароль из .env (ADMIN_PASSWORD)." -ForegroundColor Yellow
    }
}

$siteUrl = Read-Value "Публичный адрес сайта для sitemap" "http://localhost:3000"
$encodedUser = [System.Uri]::EscapeDataString($DbUser)
$encodedPassword = [System.Uri]::EscapeDataString($dbPassword)
$databaseUrl = ("postgres://{0}:{1}@{2}:{3}/{4}" -f $encodedUser, $encodedPassword, $DbHost, $DbPort, $DbName)

$newValues = @{
    "DATABASE_URL" = $databaseUrl
    "ADMIN_PASSWORD" = $adminPassword
    "NEXT_PUBLIC_SITE_URL" = $siteUrl
    "TELEGRAM_BOT_TOKEN" = $telegramToken
    "TELEGRAM_CHAT_ID" = $telegramChatId
}

$lines = New-Object System.Collections.Generic.List[string]
foreach ($key in $managed) {
    $lines.Add(("{0}={1}" -f $key, $newValues[$key]))
}
if (Test-Path -LiteralPath $EnvPath) {
    foreach ($line in [System.IO.File]::ReadAllLines($EnvPath)) {
        $index = $line.IndexOf('=')
        $key = if ($index -gt 0) { $line.Substring(0, $index).Trim() } else { "" }
        if ($managed -notcontains $key) {
            $lines.Add($line)
        }
    }
}
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($EnvPath, (($lines -join "`n") + "`n"), $utf8NoBom)
Write-Host (".env обновлён: {0}" -f $EnvPath) -ForegroundColor Green

$env:PGHOST = $DbHost
$env:PGPORT = [string]$DbPort
$env:PGUSER = $DbUser
$env:PGPASSWORD = $dbPassword
$env:PGDATABASE = $DbName
$env:DATABASE_URL = $databaseUrl
$env:TELEGRAM_BOT_TOKEN = $telegramToken
$env:TELEGRAM_CHAT_ID = $telegramChatId

if (-not $SkipInstall -and -not (Test-Path (Join-Path $RootDir "node_modules"))) {
    Write-Host "`n>> Установка зависимостей..."
    Push-Location $RootDir
    try {
        npm install
        Test-ProcessResult "npm install"
    }
    finally { Pop-Location }
}

if (-not $SkipDbCheck) {
    Write-Host "`n>> Проверка PostgreSQL..."
    Push-Location $RootDir
    try {
        node (Join-Path $PSScriptRoot "ensure-database.mjs")
        Test-ProcessResult "ensure-database"
        node (Join-Path $PSScriptRoot "check-postgres.mjs")
        Test-ProcessResult "check-postgres"
    }
    finally { Pop-Location }
}

if (-not $SkipTelegramCheck -and -not [string]::IsNullOrEmpty($telegramToken)) {
    Write-Host "`n>> Проверка Telegram Bot API..."
    $telegramCheckFailed = $false
    Push-Location $RootDir
    try {
        node (Join-Path $PSScriptRoot "check-telegram.mjs")
        if ($LASTEXITCODE -ne 0) { $telegramCheckFailed = $true }
    }
    finally { Pop-Location }
    if ($telegramCheckFailed) {
        Write-Warning "Не удалось проверить Telegram. Уведомления можно настроить позже; сайт продолжит работу."
        Write-Warning "Если вы за прокси, проверьте HTTP_PROXY / HTTPS_PROXY и доступ к api.telegram.org."
    }
}

if (-not $SkipMigration) {
    Write-Host "`n>> Применение схемы базы..."
    Push-Location $RootDir
    try {
        npx drizzle-kit push --force
        Test-ProcessResult "drizzle-kit push"
    }
    finally { Pop-Location }
}

if (-not $SkipSeed) {
    Write-Host "`n>> Заполнение контента и каталога..."
    Push-Location $RootDir
    try {
        npx tsx scripts/seed-content.ts
        Test-ProcessResult "seed-content"
    }
    finally { Pop-Location }
}

Write-Host "`nГотово. Сайт: http://localhost:3000" -ForegroundColor Green
Write-Host ("Админка: http://localhost:3000/admin/login (логин admin, пароль в .env)") -ForegroundColor Green

if (-not $NoDev) {
    $run = Read-Value "Запустить сайт сейчас? (y/n)" "y"
    if ($run.ToLowerInvariant() -eq "y") {
        Push-Location $RootDir
        try {
            npm run dev
            Test-ProcessResult "npm run dev"
        }
        finally { Pop-Location }
    }
}
