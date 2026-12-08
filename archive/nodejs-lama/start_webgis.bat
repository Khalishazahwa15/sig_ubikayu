@echo off
title WebGIS Persebaran Harga Beli & Potensi Perpindahan Pemasok Ubi Kayu Lampung
echo ==============================================================================
echo   WEBGIS UBI KAYU (SINGKONG) PROVINSI LAMPUNG
echo   Pemetaan Persebaran Harga Beli Bahan Baku & Potensi Perpindahan Pemasok
echo ==============================================================================
echo.
echo [1/2] Menjalankan Server Backend Express (Node.js) di Port 3000...
start cmd /k "title Backend Server WebGIS Ubi Kayu && node server.js"

echo [2/2] Membuka WebGIS di browser default...
timeout /t 2 >nul
start http://localhost:3000/

echo.
echo ==============================================================================
echo WebGIS aktif di http://localhost:3000/
echo Endpoint API:
echo   - GET http://localhost:3000/api/titik-sentra
echo   - GET http://localhost:3000/api/kabupaten
echo   - GET http://localhost:3000/api/perpindahan-pemasok
echo ==============================================================================
pause
