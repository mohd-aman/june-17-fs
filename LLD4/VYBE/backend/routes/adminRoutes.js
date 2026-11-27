const express = require("express");
const { authMiddleware, authorizationRoles } = require("../middleware/authMiddleware");
const { getAllTheatresAdmin, approveTheatre, rejectTheatre } = require("../controllers/theatreController");
const {getAllShowsAdmin,approveShow,rejectShow} = require("../controllers/showController")
const router = express.Router();

// All admin routes require auth + admin role
router.use(authMiddleware);
router.use(authorizationRoles('admin'));

//Theatre management
router.get("/theatres",getAllTheatresAdmin);
router.put("/theatres/approve/:id",approveTheatre);
router.put("/theatres/reject/:id",rejectTheatre);

// Show management
router.get("/shows", getAllShowsAdmin);
router.put("/shows/approve/:id", approveShow);
router.put("/shows/reject/:id", rejectShow);

module.exports = router;
