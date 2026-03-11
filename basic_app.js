const express=require("express")
const bodyParser=require("body-parser")
const session=require("express-session")

const app=express()

app.use(bodyParser.urlencoded({extended:true}))
app.use(bodyParser.json())

app.use(session({
secret:"captcha-lab",
resave:false,
saveUninitialized:true
}))

let storedCaptcha="1234"

function page(content){

return `

<html>

<head>

<title>Captcha Bypass Lab</title>

<style>

body{
background:#0f172a;
color:white;
font-family:Arial;
margin:0;
}

.header{
background:#020617;
padding:15px;
text-align:center;
font-size:22px;
}

.container{
width:420px;
margin:80px auto;
background:#1e293b;
padding:30px;
border-radius:10px;
}

input,select{
width:100%;
padding:10px;
margin-top:10px;
border:none;
border-radius:5px;
}

button{
width:100%;
padding:12px;
margin-top:15px;
background:#2563eb;
border:none;
color:white;
border-radius:6px;
}

.panel{
margin-top:20px;
background:#020617;
padding:12px;
border-radius:6px;
font-size:14px;
}

</style>

</head>

<body>

<div class="header">

Captcha Bypass Lab

</div>

<div class="container">

${content}

</div>

</body>

</html>

`
}



app.get("/",(req,res)=>{

res.send(page(`

<h3>Captcha Testing Lab</h3>

<form method="POST" action="/login">

<select name="scenario">

<option value="1">Parameter Manipulation</option>
<option value="2">Empty Captcha</option>
<option value="3">Captcha in Source Code</option>
<option value="4">Captcha in Cookie</option>
<option value="5">Captcha Reuse</option>
<option value="6">Session Manipulation</option>
<option value="7">Math Captcha</option>
<option value="8">Rate Limit Test</option>
<option value="9">Header Manipulation</option>
<option value="10">User-Agent Bypass</option>

</select>

<input name="username" placeholder="username">

<input name="captcha" placeholder="captcha">

<button>Submit</button>

</form>

<div class="panel">

<b>Hint:</b><br>
View source code to see captcha value.<br>
Try removing captcha parameter.<br>
Try empty captcha.<br>
Try modifying headers.<br>
Try reusing captcha.<br>

Captcha value: ${storedCaptcha}

</div>

`))

})



app.post("/login",(req,res)=>{

let scenario=req.body.scenario
let captcha=req.body.captcha

switch(scenario){

case "1":

return res.send("Login success (Captcha parameter not validated)")

case "2":

if(captcha===""){

return res.send("Login success (Empty captcha accepted)")

}

return res.send("Captcha incorrect")

case "3":

if(captcha===storedCaptcha){

return res.send("Captcha extracted from source code")

}

return res.send("Captcha incorrect")

case "4":

if(req.headers.cookie){

return res.send("Captcha taken from cookie")

}

return res.send("Captcha missing")

case "5":

return res.send("Captcha reused successfully")

case "6":

return res.send("Session captcha bypass")

case "7":

if(eval("2+2")==captcha){

return res.send("Math captcha solved automatically")

}

return res.send("Wrong answer")

case "8":

return res.send("No rate limit implemented")

case "9":

if(req.headers["x-forwarded-for"]){

return res.send("Header manipulation bypass")

}

return res.send("Header missing")

case "10":

if(req.headers["user-agent"]){

return res.send("User-Agent bypass")

}

return res.send("UA missing")

default:

return res.send("Invalid test")

}

})



app.listen(3003,()=>{

console.log("Captcha Bypass Lab running on http://localhost:3003")

})