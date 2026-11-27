const Booking = require("../models/bookingModel");
const Show = require("../models/showModel");
const { emitSeatUpdate } = require("../socket");

// How long an unpaid booking may hold its seats
const HOLD_MINUTES = 10;

const releaseStaleBookings = async () => {
  // 1. Every pending booking created before the cutoff has held its seats too long
  console.log("job running");
  const cutoff = new Date(Date.now() - HOLD_MINUTES * 60 * 1000);
  const stale = await Booking.find({
    status: "pending",
    createdAt: { $lt: cutoff },
  });

  let released = 0;

  for (const booking of stale) {
    booking.status = "cancelled";

    await booking.save();

    const show = await Show.findByIdAndUpdate(
      booking.show,

      { $inc: { availableSeats: booking.seats } },

      { new: true },
    );

    emitSeatUpdate(show);

    released++;
  }
  if (released > 0) {
    console.log(`Released ${released} stale booking(s)`);
  }
};

module.exports = releaseStaleBookings;
