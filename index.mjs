import express from 'express';
import mysql from 'mysql2/promise';
import 'dotenv/config';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

//setting up database connection pool
const pool = mysql.createPool({
    host: process.env.MY_HOST,
    user: process.env.MY_USER,
    password: process.env.MY_PASS,
    database: process.env.MY_DB,
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.get('/', async (req, res) => {
    res.render('index', {"currentPath": req.path});
});

app.get('/author/new', async (req, res) => {
    res.render('newAuthor', {"currentPath": req.path});
});

app.get('/quote/new', async (req, res) => {
    let authorSql = `SELECT DISTINCT authorId, firstName, lastName
                           FROM q_authors
                           ORDER BY lastName`;

    const [authorRows] = await pool.query(authorSql);
    res.render('newQuote', {"authors": authorRows, "currentPath": req.path});
});

app.post("/author/new", async function(req, res){
    let fName = req.body.fName;
    let lName = req.body.lName;
    let birthDate = req.body.birthDate;
    let deathDate = req.body.deathDate;
    let sex = req.body.sex;
    let profession = req.body.profession;
    let country = req.body.country;
    let portrait = req.body.portrait;
    let biography = req.body.biography;
    let sql = `INSERT INTO q_authors
             (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    let params = [fName, lName, birthDate, deathDate, sex, profession, country, portrait, biography];
    const [rows] = await pool.query(sql, params);
    res.render("newAuthor", {"message": "Author added!", "currentPath": req.path});
});

app.post("/quote/new", async function(req, res){
    let quote = req.body.quote;
    let authorId = req.body.authorId;
    let category = req.body.category;
    let likes = req.body.likes;

    let sql = `INSERT INTO q_quotes
             (quote, authorId, category, likes)
              VALUES (?, ?, ?, ?)`;
    let params = [quote, authorId, category, likes];
    const [rows] = await pool.query(sql, params);

    let authorSql = `SELECT DISTINCT authorId, firstName, lastName
                               FROM q_authors
                               ORDER BY lastName`;

    const [authorRows] = await pool.query(authorSql);
    res.render("newQuote", {"authors": authorRows,"message": "Quote added!", "currentPath": req.path});
});


app.get("/authors", async function(req, res){
    let sql = `SELECT *
            FROM q_authors
            ORDER BY lastName`;
    const [rows] = await pool.query(sql);
    res.render("authorList", {"authors":rows, "currentPath": req.path});
});

app.get("/quotes", async function(req, res){
    let sql = `SELECT *
            FROM q_quotes
            ORDER BY authorId`;
    const [rows] = await pool.query(sql);
    res.render("quotesList", {"quotes":rows, "currentPath": req.path});
});

app.get("/author/edit", async function(req, res){
    let authorId = req.query.authorId;
    let sql = `SELECT *,
        DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
        DATE_FORMAT(dod, '%Y-%m-%d') dodISO
        FROM q_authors
        WHERE authorId =  ${authorId}`;
    const [rows] = await pool.query(sql);
    console.log(rows);
    res.render("editAuthor", {"authorInfo":rows, "currentPath": req.path});
});

app.get("/quote/edit", async function(req, res){
    let quoteId = req.query.quoteId;
    let sql = `SELECT *
        FROM q_quotes
        WHERE quoteId = ${quoteId}`;
    const [rows] = await pool.query(sql);

    let authorSql = `SELECT DISTINCT authorId, firstName, lastName
                                   FROM q_authors
                                   ORDER BY lastName`;

    const [authorRows] = await pool.query(authorSql);
    res.render("editQuote", {"authors": authorRows, "quoteInfo":rows, "currentPath": req.path});
});



app.post("/author/edit", async function(req, res){
    let sql = `UPDATE q_authors
            SET firstName = ?,
                lastName = ?,
                dob = ?,
                dod = ?,
                sex = ?,
                profession = ?,
                country = ?,
                portrait = ?,
                biography = ?
            WHERE authorId =  ?`;

    let params = [req.body.fName,
              req.body.lName, req.body.dob, req.body.dod,
              req.body.sex, req.body.profession, req.body.country,
              req.body.portrait, req.body.biography, req.body.authorId];
    const [rows] = await pool.query(sql,params);
    res.redirect("/authors", {"currentPath": req.path});
});

app.post("/quote/edit", async function(req, res){
    let sql = `UPDATE q_quotes
            SET quote = ?,
                authorId = ?,
                category = ?,
                likes = ?
            WHERE quoteId =  ?`;

    let params = [req.body.quote,
              req.body.authorId, req.body.category, req.body.likes, req.body.quoteId];
    const [rows] = await pool.query(sql,params);
    res.redirect("/quotes", {"currentPath": req.path});
});

app.get("/author/delete", async function(req, res){
    let authorId = req.query.authorId;

    let sql = `DELETE
               FROM q_authors
               WHERE authorId =  ?`;

    const [rows] = await pool.query(sql, [authorId]);
    res.redirect("/authors", {"currentPath": req.path});
});

app.get("/quote/delete", async function(req, res){
    let quoteId = req.query.quoteId;

    let sql = `DELETE
               FROM q_quotes
               WHERE quoteId =  ?`;

    const [rows] = await pool.query(sql, [quoteId]);
    res.redirect("/quotes", {"currentPath": req.path});
});

app.get("/dbTest", async(req, res) => {
   try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

app.listen(process.env.PORT || 3000, ()=>{
    console.log("Express server running")
})