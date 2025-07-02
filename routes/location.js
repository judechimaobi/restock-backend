// const express = require('express');
// const app = express();
// app.use(express.json());

const express = require('express');
const router = express.Router();

//Enugu
// const ALLOWED_LAT = 6.5244;
// const ALLOWED_LON = 7.5086;
// const RADIUS_KM = 10;

// Location Radius
// 6.435830, 7.525370 - Independence layout (as center)
// 6.405276822919868, 7.556261086478995 - Ugwuaji - ~4.77 km
// 6.470541636580915, 7.522050269200235 - Godfrey okoye - ~3.87 km
// 6.461075173388327, 7.553518447119094 - Okiano - ~4.45 km
// 6.451608533066794, 7.471383615762072 - Coal camp - ~6.22 km
// 6.3867716501238005, 7.489138596881428 - Garriki - ~6.87 km

// Independence layout as center
const ALLOWED_LAT = 6.435832;
const ALLOWED_LON = 7.513125;
const RADIUS_KM = 6.5;

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2-lat1) * Math.PI/180;
  const dLon = (lon2-lon1) * Math.PI/180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

router.post('/check-location', (req, res) => {
  const { lat, lon } = req.body;
  const distance = getDistanceFromLatLonInKm(lat, lon, ALLOWED_LAT, ALLOWED_LON);
  res.json({ allowed: distance <= RADIUS_KM });
});

router.get('/allowed-location', (req, res) => {
  // This endpoint can be used to get the allowed location for the frontend
  res.json({ lat: ALLOWED_LAT, lon: ALLOWED_LON, radius: RADIUS_KM });
});
module.exports = router;
