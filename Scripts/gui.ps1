Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Create the main form
$form = New-Object System.Windows.Forms.Form
$form.Text = 'APBA Control Panel'
$form.Size = New-Object System.Drawing.Size(400,250)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.BackColor = [System.Drawing.Color]::FromArgb(240, 240, 240) # Light gray

# Define a common font
$font = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)

# Button 1 - Reset DB
$button1 = New-Object System.Windows.Forms.Button
$button1.Text = 'Reset DB'
$button1.Size = New-Object System.Drawing.Size(150,50)
$button1.Location = New-Object System.Drawing.Point(50,100)
$button1.Font = $font
$button1.BackColor = [System.Drawing.Color]::LightCoral
$button1.ForeColor = [System.Drawing.Color]::White
$button1.FlatStyle = 'Flat'
$button1.Add_Click({
    Start-Process "C:\Users\Acer\Desktop\Projeto\LEI-SEM5-PI-2025-26-3DB-02\Scripts\reset-db.bat"
})

# Button 2 - Run App
$button2 = New-Object System.Windows.Forms.Button
$button2.Text = 'Run App'
$button2.Size = New-Object System.Drawing.Size(150,50)
$button2.Location = New-Object System.Drawing.Point(200,100)
$button2.Font = $font
$button2.BackColor = [System.Drawing.Color]::LightGreen
$button2.ForeColor = [System.Drawing.Color]::White
$button2.FlatStyle = 'Flat'
$button2.Add_Click({
    Start-Process "C:\Users\Acer\Desktop\Projeto\LEI-SEM5-PI-2025-26-3DB-02\Scripts\run-app.bat"
})

# Add buttons to the form
$form.Controls.Add($button1)
$form.Controls.Add($button2)

# Show the form
$form.ShowDialog()
