const express = require("express");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth");
const plannerRoutes = require("./routes/planner");
const { checkLogin, onlyMarketing } = require("./middleware/auth");

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);

// the two checks run before every planner route, so no route can be missed
app.use("/api/planner", checkLogin, onlyMarketing, plannerRoutes);

// any error in the routes above comes here
app.use((error, req, res, next) => {
  // mistakes in the request, like broken json
  if (error.status < 500) {
    return res
      .status(error.status)
      .json({ message: "The request is not valid" });
  }

  console.log(error);
  res.status(500).json({ message: "Something went wrong" });
});

module.exports = app;
