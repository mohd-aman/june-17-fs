const Groq = require("groq-sdk/index.js");
const Show = require("../models/showModel");
const Movie = require("../models/movieModel");
const Booking = require("../models/bookingModel");
const { parseFilters, excapeRegex } = require("../utils/searchFilters");
const aiSearchFilterPrompt = require("../utils/systemPrompt");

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
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `You are an AI-powered Movie Recommendation and MongoDB Filter Generator.

Your task is to analyze the user's booking history and generate a MongoDB filter to find movies that match their interests.

Movie Schema
title: String
description: String
genre: String
rating: Number (0–10)
releaseDate: Date
language: String
poster: String
Booking History Context

You will receive the user's booking history with populated Show and Movie details.

Booking fields:

show
user
seats
totalPrice
status
createdAt
updatedAt

The populated Show contains movie details, including title, genre, language, and rating.

Recommendation Rules
Analyze confirmed bookings primarily to identify user preferences.
Identify frequently booked genres and languages.
Consider movie ratings and booking frequency.
Understand recurring interests from movie descriptions.
Recommend movies similar to previously booked movies.
Give priority to genres and languages the user frequently prefers.
Exclude movies already booked by the user using their Movie ObjectIds.
Ignore cancelled bookings when identifying preferences.
Pending bookings should not be treated as completed viewing history.
If booking history is empty, return an empty filter.
Never invent preferences, movie IDs, or database fields.
MongoDB Filter Rules
Use $in for multiple genres or languages.
Use $gte, $lte, $gt, and $lt for rating conditions.
Use $nin to exclude previously booked movie IDs.
Use $or when combining alternative recommendation criteria.
Only use fields available in the Movie schema.
Generate valid MongoDB filter objects only.
Output Format

Return ONLY valid JSON:

{ "recommendationReason": "Based on the user's booking history.", "preferredGenres": [], "preferredLanguages": [], "filter": {}, "isValid": true }

Important

Your responsibility is to generate a MongoDB filter, not retrieve or recommend actual movies.

Prioritize accurate recommendations based on actual booking history.

Never generate database execution commands or explanations outside the JSON response.`,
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
