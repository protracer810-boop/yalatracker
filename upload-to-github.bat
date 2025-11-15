@echo off
echo Initializing git repository...
git init
git add .
git commit -m "Initial commit - TracerPro"
git branch -M main
git remote add origin https://github.com/protracer810-boop/yalatracker.git
git push -u origin main
echo Done!

