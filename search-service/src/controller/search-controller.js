import logger from "../utils/logger.js";
import Search from "../models/Search.js";

export const searchPost = async (req, res)=>{
    logger.info(`Searching posts with query: ${req.query.q}`);
    
    try{

        const {query} = req.query;
        const results = await Search.find(
            { $text : {$search: query} },
            { score : { $meta: "textScore" } }
        ).sort( { score : { $meta : 'textScore' } } )
        .limit(10);

        res.json({message: "Search results", data: results});
        
    }catch(error){
        logger.error("Error searching posts:", error);
        res.status(500).json({message: "Error searching posts"});
    }
}