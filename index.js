const express = require("express");
const bodyParser = require("body-parser");
const WebSocket = require("ws");
const passport = require("passport");
const session = require("express-session");
const MongoDBStore = require("connect-mongodb-session")(session);
const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");



const PORT = 3000;
app = express();
app.use(bodyParser.urlencoded({ extended: true }));

mongoose.connect('mongodb://127.0.0.1:27017/chatApp')
.then(conn => console.log(conn.modles));
const Schema = mongoose.Schema;

const userSchema = new Schema({
    username: String,
    password: String
});

const messageSchema = new Schema({
    senderName: String,
    messageContent: String
})

userSchema.plugin(passportLocalMongoose);
const User = mongoose.model("User", userSchema);
const Message = mongoose.model("Message", messageSchema);

app.use(session({
    secret: "secret",
    resave: false,
    saveUninitialized: false,
    store: new MongoDBStore({
        mongoURL: '127.0.0.1:27017',
        collection: 'chatApp'
    }, err => console.log(err))
}));

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

const LocalStrategy = require('passport-local').Strategy;
passport.use(new LocalStrategy(User.authenticate()));

let viewCount = 0;

app.get("/", (req, res) => {
    console.log("Yay, a visitor!");
    // console.log(req);
    res.send("Welcome to the web server!");
})

app.get("/create-account", (req, res) => {
    if (req.isAuthenticated()) res.redirect("/chat");
    res.sendFile("create-account.html", {root: __dirname});
})

app.post("/create-account", (req, res) => {
    if (req.isAuthenticated()) res.redirect("/chat");
    User.register(new User({
        username: req.body.username
    }), req.body.password, (err, user) => {
        if (err) {
            console.log(err);
            res.send("Error");
        }
        passport.authenticate('local')(req, res, () => {
            res.redirect("/chat");
        })
    })
})

app.get("/login", (req, res) => {
    if (req.isAuthenticated()) res.redirect("/chat");
    res.sendFile("login.html", {root: __dirname});
})

app.post("/login", passport.authenticate('local', {failureRedirect: "/login", failureFlash: false}), (req, res) => {
    res.redirect("/chat");
})

app.get("/chat", (req, res) => {
    if (!req.isAuthenticated()) res.redirect("/login");
    res.sendFile("chat.html", {root: __dirname});
        
})

app.get("/hello", (req, res) => {
    res.send("<h1>Hello</h1><p>How are you?</p>");
})

app.get("/html", (req, res) => {
    console.log(__dirname);
    res.sendFile("index.html", {root: __dirname});
})

// url parameter
app.get("/params/:display", (req, res) => {
    res.send(req.params.display);
})

// url query
app.get("/query", (req, res) => {
    res.send(`The number is: ${req.query.number} and the text is: ${req.query.text}.`);
})

/*
https://www.google.com/search?
q=why+is+concurrent+programming+the+best&
sca_esv=002f5cc141b4142f&
source=hp&
ei=c6bKaaHuHe_OhbIPmOCMoQc&
iflsig=AFdpzrgAAAAAacq0g9N9hOuc4O5EPM-9RQFWLu0P1fQX&
ved=0ahUKEwjh896Sh8iTAxVvZ0EAHRgwI3QQ4dUDCBY&uact=5&
oq=why+is+concurrent+programming+the+best&
gs_lp=Egdnd3Mtd2l6IiZ3aHkgaXMgY29uY3VycmVudCBwcm9ncmFtbWluZyB0aGUgYmVzdDIHECEYoAEYCjIEECEYFTIFECEYnwUyBRAhGJ8FMgUQIRifBTIFECEYnwUyBRAhGJ8FMgUQIRifBTIFECEYnwUyBRAhGJ8FSPaQAVCnTljGjwFwBHgAkAEAmAHBAaABjAuqAQQyOS4xuAEDyAEA-AEBmAIhoAKhC6gCCsICChAAGAMY6gIYjwHCAgoQLhgDGOoCGI8BwgIOEC4YgAQYsQMY0QMYxwHCAgsQABiABBixAxiDAcICCxAuGIAEGLEDGIMBwgIEEAAYA8ICDhAuGIAEGLEDGIMBGIoFwgIIEC4YgAQYsQPCAgUQABiABMICDhAAGIAEGLEDGIMBGIoFwgIREC4YgAQYsQMYgwEYxwEYrwHCAgsQABiABBixAxiKBcICCBAAGIAEGLEDwgIFEC4YgATCAgsQLhiABBjRAxjHAcICCxAuGIAEGMcBGK8BwgIREC4YgAQYsQMYxwEYigUYrwHCAhEQLhiABBixAxjRAxiDARjHAcICBhAAGBYYHsICCBAAGBYYChgewgIIEAAYogQYiQXCAggQABiABBiiBMICBRAAGO8FwgIFECEYoAGYAwTxBXORAshqsqAOkgcEMzIuMaAHo_oBsgcEMjguMbgHlgvCBwY3LjI0LjLIByuACAA&sclient=gws-wiz&sei=iqbKafyXDpSghbIPt_DE-Ac
*/

// http://localhost:3000/query?number=42&text=JavaScript

// https://moodle.cct.ie/course/view.php?id=1996#section-7

app.post("/form", (req, res) => {
    if (req.body.password == "password") {
        res.redirect("/hello");
    }
    res.send(`The username is: ${req.body.username} and the password is: ${req.body.password}`);
})

const httpServer = app.listen(PORT, () => {
    console.log(`Listening on port: ${PORT}`);
    console.log(`http://localhost:${PORT}`);
});

const wsServer = new WebSocket.Server( { noServer: true });

httpServer.on("upgrade", async (request, socket, head) => {
    wsServer.handleUpgrade(request, socket, head, (ws) => {
         wsServer.emit("connection", ws, request);
    });
});

// Group Chat
wsServer.on("connection", (ws) => {
    ws.on("message", (message) => {
        console.log(message);
        // process/parse
        console.log(message.toLocaleString());
        message = JSON.parse(message.toLocaleString());
        Message.create({
            senderName: message.username,
            messageContent: message.message
        });
        wsServer.clients.forEach(client => {
            if (client.readyState == WebSocket.OPEN) client.send(JSON.stringify(message));
        })
        // relay the message to the other clients
    })
})