const {z} = require("zod");

const Movie = require('../models/movieModel');

// The genres the Movie schema allows, read from the schema itself
const GENRES = Movie.schema.path("genre").enumValues; 

const filterSchema = z.object({
  genre: z.preprocess(
    (val) =>
      typeof val === "string"
        ? GENRES.find(
            (g) => g.toLowerCase() === val.trim().toLowerCase()
          )
        : val,
    z.enum(GENRES).optional()
  ),

  language: z.string().max(30).optional(),
  movieTitle: z.string().max(100).optional(),
  theatreName: z.string().max(100).optional(),

  dateFrom: z.iso.date().optional(),
  dateTo: z.iso.date().optional(),

  timeFrom: z.string().optional(),
  timeTo: z.string().optional(),

  availableSeatsMin: z.coerce.number().int().min(0).optional(),
  availableSeatsMax: z.coerce.number().int().min(0).optional(),

  totalSeatsMin: z.coerce.number().int().min(0).optional(),
  totalSeatsMax: z.coerce.number().int().min(0).optional(),

  ticketPriceMin: z.coerce.number().min(0).optional(),
  ticketPriceMax: z.coerce.number().min(0).optional(),

  isActive: z.literal(true).default(true),
})


const parseFilters = (aiText)=>{
  let json;
  try{
    json = JSON.parse(aiText);
  }catch{
    return null;
  }
  const result  = filterSchema.safeParse(json);
  console.log(result);
  if(!result.success) return null;
  const found = Object.values(result.data).some((value)=>value!=undefined);
  return found ? result.data:null;
}

const excapeRegex = (text)=>{
   text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

module.exports = {parseFilters, excapeRegex}

