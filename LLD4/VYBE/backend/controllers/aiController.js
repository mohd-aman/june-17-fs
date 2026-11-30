const Groq = require("groq-sdk/index.js");
const Show = require("../models/showModel");
const Movie = require("../models/movieModel");
const Booking = require("../models/bookingModel");
const { parseFilters, excapeRegex } = require("../utils/searchFilters");
const {aiSearchFilterPrompt, aiRecommendationPrompt} = require("../utils/systemPrompt");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  timeout: 5000,
  maxRetries: 1,
});

const searchShows = async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }
    const chatResponse = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: aiSearchFilterPrompt,
        },
        { role: "user", content: query },
      ],
      temperature: 0.1,
    });
    console.log(chatResponse.choices[0].message.content.trim());
    const aiText = chatResponse.choices[0].message.content.trim();
    let filters = parseFilters(aiText);
    console.log(filters);
    if (!filters) {
      return res.status(200).json({
        success: true,
        message: "Could not interpret the search query. Showing all shows.",
        data: await Show.find({ isActive: true })
          .populate("movie", "title genre language rating poster")
          .populate("theatre", "name address"),
      });
    }

    if(filters.title){
      filters.title = {$regex:excapeRegex(filters.title),$options:"i"}
    }

    const filteredShows = await Show.find(filters)
      .populate("movie", "title genre language rating poster")
      .populate("theatre", "name address")
      .lean();
    res.status(200).json({
      success: true,
      message: "success",
      data: filteredShows,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({
      success: false,
      message: "Something went wrong with the search",
    });
  }
};

const getRecommendationsForUser = async (req, res) => {
  try {
    const booking = await Booking.find({ user: req.user.userId }).populate({
      path: "show",
      populate: [
        { path: "movie", select: "title genre language poster" },
        { path: "theatre", select: "name address" },
      ],
      select: "movie theatre date time ticketPrice",
    });

    if (booking.length === 0) {
      const topMovies = await Movie.find()
        .sort({ rating: -1 })
        .limit(5)
        .select("title genre language rating");
      return res.status(200).json({
        success: true,
        message: "Here are our top-rated movies to get you started",
        data: topMovies,
      });
    }

    const chatResponse = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL,
      messages: [
        {
          role: "system",
          content: aiRecommendationPrompt,
        },
        { role: "user", content: `${booking}` },
      ],
      temperature: 0.1,
    });
    console.log(chatResponse.choices[0].message.content.trim());
    const aiResponse = JSON.parse(
      chatResponse.choices[0].message.content.trim(),
    );

    const filteredMovies = await Movie.find(aiResponse.filter).limit(10);

    res.status(200).json({
      success: true,
      message: "success",
      data: filteredMovies,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({
      success: "false",
      message: "Something went wrong",
    });
  }
};

module.exports = { searchShows, getRecommendationsForUser };
