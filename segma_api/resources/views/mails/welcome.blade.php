<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
        }
        .btn {
            background-color: #C40D2E;
            color: white;
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 4px;
            display: inline-block;
            margin-top: 10px;
        }
        h1{
            text-align: center;
            color: #C40D2E
        }
    </style>
    <title>Welcome to Segma</title>
</head>
<body>
    <h1>Welcome to Segma</h1>
    <p>Hi {{ $user->first_name }} {{ $user->last_name }},</p>
    <p>We're excited to have you on board. Discover our new and exclusive watches!</p>
    
    <a href="http://localhost:5173" class="btn">Visit Segma</a>

    <div style="margin-top: 20px;">
        <img src="{{ asset('storage/' . $user->profile_img) }}" alt="User profile image" width="150" style="border-radius: 8px;">
    </div>
</body>
</html>
