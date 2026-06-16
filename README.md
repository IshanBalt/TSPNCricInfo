🏏 TSPN Cricinfo

A modern cricket analytics platform built for tracking player statistics, match records, ratings, performance trends, and AI-powered cricket insights.

Overview

TSPN Cricinfo is a web-based cricket statistics dashboard designed to provide detailed player analytics, match summaries, records, ratings, and team simulations. The platform automatically syncs data from Google Sheets and uses AI-generated insights to create match recaps and player projections.

Features
📊 Player Statistics

Track comprehensive player performance metrics including:

Runs
Innings
Batting Average
Strike Rate
Balls Faced
Wickets
Economy Rate
Balls Bowled
Half Centuries
Centuries
🏆 Records & Achievements

Automatically tracks:

Highest Individual Score
Lowest Score
Orange Cap (Most Runs)
Purple Cap (Most Wickets)
Season Leaders
⭐ Player Rating System

Custom-built rating engine calculates:

Batting Rating

Based on:

Batting Average
Strike Rate
Bowling Rating

Based on:

Economy Rate
Wicket Rate
Bowling Efficiency

Each player receives:

Batting Rating (0–10)
Bowling Rating (0–10)
Overall Rating
📈 Visual Analytics

Interactive charts and visualizations:

Runs Distribution
Wickets Distribution
Player Performance Trends
Radar Charts
Team Comparison Bars

Powered by Chart.js.

🤖 AI Match Recaps

Uses Groq LLMs to automatically generate professional match summaries.

Features:

Sportscaster-style commentary
Top performers highlighted
Match statistics summarized
Cached for faster loading

Example:

"Ishan starred with a blistering 60-run innings while also leading the bowling attack with 3 wickets. His all-round performance powered Team A to victory in one of the season's most exciting contests."

🔮 AI Player Projections

Predicts next-match performance using player statistics.

Forecasts:

Expected Runs
Expected Wickets

Powered by:

Groq API
Llama 3 Models
⚔️ Player Comparison Tool

Compare any two players side-by-side:

Runs
Average
Strike Rate
Wickets
Economy

Includes visual comparison bars and AI projections.

🎯 Team Simulation Engine

Automatically generates random teams and calculates:

Team Strength
Aggregate Statistics
Win Probability
Team Comparison Metrics

Simulation includes:

Batting Strength
Bowling Strength
Overall Team Rating
📂 Google Sheets Integration

Live synchronization from Google Sheets.

Automatically imports:

Player Statistics
Match Records
Season Data
Historical Results
🗓️ Season Management

Supports multiple cricket seasons.

Features:

Automatic season detection
Legacy season support
Monthly season organization
Historical game tracking
🌎 Overseas Player Tracking

Special support for overseas players using custom indicators.

Example:

Kruthik ✈
Thomas ✈
👤 Player Profiles

Individual player dashboards include:

Match-by-Match Runs
Match-by-Match Wickets
Trend Analysis
Performance Radar
Consistency Metrics
Career Overview

Trend Detection:

📈 Upwards
➖ Static
📉 Downwards
Tech Stack
Frontend
HTML
CSS
JavaScript
Charts
Chart.js
Data Storage
Local Storage
Session Storage
Google Sheets
AI
Groq API
Llama 3.1 8B Instant
Llama 3.3 70B Versatile
Key Analytics Metrics
Batting
Runs
Average
Strike Rate
Half Centuries
Centuries
Bowling
Wickets
Economy
Wicket Rate
Bowling Efficiency
Team Metrics
Total Runs
Total Wickets
Team Strength
Win Probability
Project Structure
TSPN-Cricinfo/
│
├── Home Dashboard
├── Player Statistics
├── Records
├── Ratings
├── Comparisons
├── Team Simulation
├── Profiles
├── AI Recaps
├── Google Sheets Sync
└── Season Management
Future Improvements
Live Match Scoring
Elo Rating System
Fantasy Cricket Mode
Advanced Bowling Analytics
Player Awards
Mobile App Support
Real-Time Match Updates
Team Draft System
Author

Developed for the TSPN Cricket League to provide advanced statistics, analytics, and AI-powered cricket insights for players and fans.

TSPN Cricinfo — Where cricket meets data. 🏏📊
