const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
require("dotenv").config(); 

const app = express();

app.use(cors({ origin: "http://localhost:8080", credentials: true }));

app.use(express.json());

const routesDirectory = path.join(__dirname, "routes");

fs.readdirSync(routesDirectory).forEach(file => {
  if (!file.endsWith(".js")) return;

  const routePath = path.join(routesDirectory, file);
  const route = require(routePath);

    const routeName = file.replace(".routes.js", "");
    app.use(`/api/${routeName}`, route);
});

app.listen(process.env.PORT, () => {
  console.log(`Backend running on port ${process.env.PORT}`);
});
