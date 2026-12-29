# PowerShell script to run database migrations
$workspace = "C:\Users\Administrador\Documents\LDC\PROJETOS\ProfilleXY"
Set-Location $workspace

Write-Host "=== Execução de migrações do banco de dados ===" -ForegroundColor Cyan

# Run the migration script (ESM version)
node .\scripts\db\migrate-simple.mjs
$result = $LASTEXITCODE

if ($result -eq 0) {
    Write-Host "=== Migrações concluídas com sucesso ===" -ForegroundColor Green
    
    # Run seed
    Write-Host "=== Iniciando seed de dados ===" -ForegroundColor Cyan
    node .\scripts\db\seed.js
    $seedResult = $LASTEXITCODE
    
    if ($seedResult -eq 0) {
        Write-Host "=== Seed concluído com sucesso ===" -ForegroundColor Green
    } else {
        Write-Host "=== Erro no seed ===" -ForegroundColor Red
    }
} else {
    Write-Host "=== Erro nas migrações ===" -ForegroundColor Red
}

Write-Host "=== Próximo passo: Configure o .env e rode o servidor ===" -ForegroundColor Yellow