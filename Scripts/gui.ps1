# Load required .NET assemblies for WinForms and drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Base folder where this script lives (makes paths portable)
$Root = $PSScriptRoot

# Optional: allow an override via environment variable PROJECT_ROOT
if ($env:PROJECT_ROOT -and (Test-Path $env:PROJECT_ROOT)) {
    $Root = $env:PROJECT_ROOT
}

# ----- UI SETUP -----

# Create the main window
$form = New-Object System.Windows.Forms.Form
$form.Text = 'APBA Control Panel'
$form.Size = New-Object System.Drawing.Size(600,320)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.BackColor = [System.Drawing.Color]::FromArgb(240, 240, 240)

# Path to the image relative to the script
$logoPath = Join-Path $Root 'Images/logo.png'

# Safely load an image (prevents locking the file)
function Get-ImageSafe($path) {
    if (-not (Test-Path $path)) { return $null }
    $fs = [System.IO.File]::Open($path, 'Open', 'Read', 'Read')
    try {
        $img = [System.Drawing.Image]::FromStream($fs)
        return [System.Drawing.Bitmap]::new($img)  # clone so the file is not locked
    } finally {
        $fs.Dispose()
    }
}

# PictureBox for the logo
$logo = New-Object System.Windows.Forms.PictureBox
$logo.Dock = 'Top'
$logo.Height = 80               # adjust desired height
$logo.SizeMode = 'Zoom'         # keep aspect ratio
$logo.BackColor = 'Transparent' # optional

$img = Get-ImageSafe $logoPath
if ($img) {
    $logo.Image = $img
} else {
    # if not found, show a simple placeholder (optional)
    $logo.BorderStyle = 'FixedSingle'
    $logo.SizeMode = 'CenterImage'
    $logo.Image = [System.Drawing.Bitmap]::new(1,1)
}

# Add the logo, ensure it sits at the top
$form.Controls.Add($logo)
$form.Controls.SetChildIndex($logo, 0)

# Title label (centered)
$title = New-Object System.Windows.Forms.Label
$title.Text = "Autoridad Portuaria Bahía de Algeciras (APBA)`nSmart Port Management System"
$title.AutoSize = $false
$title.Dock = 'Top'
$title.Height = 70
$title.TextAlign = 'MiddleCenter'
$title.Font = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold)
$title.Padding = New-Object System.Windows.Forms.Padding(12,10,12,6)
$title.ForeColor = [System.Drawing.Color]::FromArgb(30, 30, 30)
$title.UseCompatibleTextRendering = $true

# Common font for all buttons
$font = New-Object System.Drawing.Font('Segoe UI', 12, [System.Drawing.FontStyle]::Bold)

# Helper function to start a .bat file located under $Root
function Start-LocalBat($name) {
    $bat = Join-Path $Root $name
    if (-not (Test-Path $bat)) {
        [System.Windows.Forms.MessageBox]::Show(
                "File not found: $bat",
                "Error",
                [System.Windows.Forms.MessageBoxButtons]::OK,
                [System.Windows.Forms.MessageBoxIcon]::Error
        ) | Out-Null
        return
    }
    Start-Process -FilePath $bat -WorkingDirectory $Root
}

# ----- BUTTONS -----

# Button 1 - Reset Database
$button1 = New-Object System.Windows.Forms.Button
$button1.Text = 'Reset Database'
$button1.Size = New-Object System.Drawing.Size(180,55)
$button1.Location = New-Object System.Drawing.Point(110,170)
$button1.Font = $font
$button1.BackColor = [System.Drawing.Color]::LightCoral
$button1.ForeColor = [System.Drawing.Color]::White
$button1.FlatStyle = 'Flat'
$button1.Add_Click({
    if ([Windows.Forms.MessageBox]::Show(
            "This will RESET the database. Continue?",
            "Confirm", 'YesNo','Warning') -ne 'Yes') { return }
    Start-LocalBat "reset-db.bat"
})

# Button 2 - Run App
$button2 = New-Object System.Windows.Forms.Button
$button2.Text = 'Run App'
$button2.Size = New-Object System.Drawing.Size(180,55)
$button2.Location = New-Object System.Drawing.Point(310,170)
$button2.Font = $font
$button2.BackColor = [System.Drawing.Color]::LightGreen
$button2.ForeColor = [System.Drawing.Color]::White
$button2.FlatStyle = 'Flat'
$button2.Add_Click({
    if ([Windows.Forms.MessageBox]::Show(
            "This will Run the APBA Smart Port Management System. Continue?",
            "Confirm", 'YesNo','Warning') -ne 'Yes') { return }
    Start-LocalBat "run-backend-app.bat"
})

# Add controls to the form
$form.Controls.Add($button1)
$form.Controls.Add($button2)
$form.Controls.Add($title)

# Show the window (blocks until closed)
$form.ShowDialog() | Out-Null
