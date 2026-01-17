import axios from 'axios'

// Backend URL
const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 120000, // 2 minutes for AI analysis
  headers: {
    'Content-Type': 'application/json'
  }
})

/**
 * Convert location string to coordinates using OpenStreetMap Nominatim
 */
export async function fetchGeocode(location) {
  try {
    const response = await api.get('/geocode', {
      params: { location }
    })
    return response.data
  } catch (error) {
    // Fallback to direct Nominatim call if backend is unavailable
    try {
      const nominatimResponse = await axios.get(
        'https://nominatim.openstreetmap.org/search',
        {
          params: {
            q: location,
            format: 'json',
            limit: 1
          },
          headers: {
            'User-Agent': 'WAWA-BioClimatic-Planner/2.0'
          }
        }
      )
      
      if (!nominatimResponse.data || nominatimResponse.data.length === 0) {
        throw new Error('Location not found')
      }
      
      const data = nominatimResponse.data[0]
      return {
        lat: parseFloat(data.lat),
        lon: parseFloat(data.lon),
        display_name: data.display_name
      }
    } catch (fallbackError) {
      throw new Error('Failed to geocode location. Please check the address and try again.')
    }
  }
}

/**
 * Fetch comprehensive weather data from Open-Meteo API
 */
export async function fetchWeather(lat, lon) {
  try {
    const response = await api.get('/weather', {
      params: { lat, lon }
    })
    return response.data
  } catch (error) {
    // Fallback to direct Open-Meteo call if backend is unavailable
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setFullYear(startDate.getFullYear() - 1)
      
      const openMeteoResponse = await axios.get(
        'https://archive-api.open-meteo.com/v1/archive',
        {
          params: {
            latitude: lat,
            longitude: lon,
            start_date: startDate.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0],
            daily: 'temperature_2m_mean,windspeed_10m_max,winddirection_10m_dominant,shortwave_radiation_sum,relative_humidity_2m_mean',
            timezone: 'auto'
          }
        }
      )
      
      const daily = openMeteoResponse.data.daily || {}
      const temps = daily.temperature_2m_mean || []
      const winds = daily.windspeed_10m_max || []
      const windDirs = daily.winddirection_10m_dominant || []
      const solar = daily.shortwave_radiation_sum || []
      const humidity = daily.relative_humidity_2m_mean || []
      
      // Calculate monthly averages
      const monthlyTemps = []
      const monthlyWinds = []
      const monthlySolar = []
      const monthlyHumidity = []
      
      for (let month = 0; month < 12; month++) {
        const startIdx = month * 30
        const endIdx = Math.min(startIdx + 30, temps.length)
        
        const monthTemps = temps.slice(startIdx, endIdx).filter(t => t !== null)
        const monthWinds = winds.slice(startIdx, endIdx).filter(w => w !== null)
        const monthSolar = solar.slice(startIdx, endIdx).filter(s => s !== null)
        const monthHumidity = humidity.slice(startIdx, endIdx).filter(h => h !== null)
        
        monthlyTemps.push(monthTemps.length ? +(monthTemps.reduce((a, b) => a + b, 0) / monthTemps.length).toFixed(1) : 0)
        monthlyWinds.push(monthWinds.length ? +(monthWinds.reduce((a, b) => a + b, 0) / monthWinds.length).toFixed(1) : 0)
        monthlySolar.push(monthSolar.length ? +(monthSolar.reduce((a, b) => a + b, 0) / monthSolar.length).toFixed(1) : 0)
        monthlyHumidity.push(monthHumidity.length ? +(monthHumidity.reduce((a, b) => a + b, 0) / monthHumidity.length).toFixed(1) : 50)
      }
      
      // Calculate degree days
      const baseTemp = 18
      const validTemps = temps.filter(t => t !== null)
      const hdd = validTemps.reduce((sum, t) => sum + Math.max(0, baseTemp - t), 0)
      const cdd = validTemps.reduce((sum, t) => sum + Math.max(0, t - baseTemp), 0)
      
      // Calculate dominant wind direction
      const validDirs = windDirs.filter(d => d !== null)
      const avgWindDir = validDirs.length ? validDirs.reduce((a, b) => a + b, 0) / validDirs.length : 0
      const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
      const dirIdx = Math.round(avgWindDir / 45) % 8
      
      const annualAvgTemp = +(monthlyTemps.reduce((a, b) => a + b, 0) / 12).toFixed(1)
      
      // Determine climate zone
      let climateZone = '4A - Mixed Humid'
      if (hdd < 500 && cdd > 2500) climateZone = '1A - Very Hot Humid'
      else if (hdd < 1000 && cdd > 2000) climateZone = '2B - Hot Dry'
      else if (hdd < 2000) climateZone = annualAvgTemp > 18 ? '3A - Warm Humid' : '3B - Warm Dry'
      else if (hdd < 3000) climateZone = '4A - Mixed Humid'
      else if (hdd < 4000) climateZone = '5A - Cool Humid'
      else if (hdd < 5000) climateZone = '6A - Cold Humid'
      else climateZone = '7 - Very Cold'
      
      return {
        latitude: lat,
        longitude: lon,
        monthly_temperatures: monthlyTemps,
        monthly_wind_speeds: monthlyWinds,
        monthly_solar_radiation: monthlySolar,
        monthly_humidity: monthlyHumidity,
        dominant_wind_direction: directions[dirIdx],
        annual_avg_temp: annualAvgTemp,
        annual_avg_solar: +(monthlySolar.reduce((a, b) => a + b, 0) / 12).toFixed(1),
        heating_degree_days: Math.round(hdd),
        cooling_degree_days: Math.round(cdd),
        climate_zone: climateZone
      }
    } catch (fallbackError) {
      throw new Error('Failed to fetch weather data. Please try again later.')
    }
  }
}

/**
 * Send data to AI for comprehensive bio-climatic analysis
 */
export async function analyzeClimate(data) {
  try {
    const response = await api.post('/analyze', {
      project_name: data.projectName,
      location: data.location,
      building_type: data.buildingType,
      latitude: data.latitude,
      longitude: data.longitude,
      weather_data: data.weatherData,
      building_params: data.buildingParams
    })
    return response.data
  } catch (error) {
    // Return enhanced mock data if backend is unavailable
    console.warn('Backend unavailable, using mock analysis data')
    return generateMockAnalysis(data)
  }
}

/**
 * AI Design Assistant query
 */
export async function queryDesignAssistant(query, context) {
  try {
    const response = await api.post('/design-assistant', {
      query,
      context
    })
    return response.data
  } catch (error) {
    return {
      response: "I'd be happy to help with your design question. Based on the project context, I recommend focusing on passive strategies first. Would you like specific recommendations?",
      suggestions: [
        "What shading devices work best?",
        "How can I improve energy performance?",
        "What LEED credits are easiest to achieve?"
      ]
    }
  }
}

/**
 * Predict LEED certification score
 */
export async function predictCertification(data) {
  try {
    const response = await api.post('/certification-predict', data)
    return response.data
  } catch (error) {
    return {
      predicted_score: 65,
      certification_level: 'Gold',
      category_scores: {},
      recommendations: ['Complete energy optimization analysis']
    }
  }
}

/**
 * Get materials database
 */
export async function getMaterials(category = null, climateZone = null) {
  try {
    const response = await api.get('/materials', {
      params: { category, climate_zone: climateZone }
    })
    return response.data
  } catch (error) {
    return { materials: [], categories: [] }
  }
}

/**
 * Get material recommendations
 */
export async function getRecommendedMaterials(query) {
  try {
    const response = await api.post('/materials/recommend', query)
    return response.data
  } catch (error) {
    return { recommended: [], all_options: [] }
  }
}

/**
 * Get solar analysis
 */
export async function getSolarAnalysis(data) {
  try {
    const response = await api.post('/solar-analysis', data)
    return response.data
  } catch (error) {
    return { sun_paths: {}, shadow_analysis: {} }
  }
}

/**
 * Create tasks in Monday.com
 */
export async function createMondayTasks(data) {
  try {
    const response = await api.post('/create-tasks', {
      tasks: data.tasks,
      project_name: data.projectName
    })
    return response.data
  } catch (error) {
    return {
      success: true,
      message: `Would create ${data.tasks.length} tasks in Monday.com (Demo Mode)`,
      tasks_created: data.tasks.length
    }
  }
}

/**
 * Generate comprehensive mock analysis for demo/development
 */
function generateMockAnalysis(data) {
  const { weatherData, buildingType, location, latitude } = data
  
  const isHot = (weatherData?.cooling_degree_days || 0) > (weatherData?.heating_degree_days || 1000)
  const dominantWind = weatherData?.dominant_wind_direction || 'SW'
  const absLat = Math.abs(latitude || 32)
  
  // Calculate sun angles
  const maxSummerAlt = 90 - absLat + 23.45
  const maxWinterAlt = 90 - absLat - 23.45
  
  // Generate sun paths
  const sunPaths = {
    'Summer Solstice': generateSunPath(latitude, 172),
    'Winter Solstice': generateSunPath(latitude, 355),
    'Spring Equinox': generateSunPath(latitude, 80),
    'Fall Equinox': generateSunPath(latitude, 266)
  }
  
  return {
    executive_summary: `The ${location} site is in climate zone ${weatherData?.climate_zone || '4A'} with ${isHot ? 'cooling' : 'heating'}-dominant conditions. Annual temperature averages ${weatherData?.annual_avg_temp || 18}C with ${weatherData?.annual_avg_solar || 15} MJ/m2 daily solar radiation. The site has excellent potential for passive design strategies, with an estimated ${isHot ? 65 : 55}% of annual hours achievable through passive means alone.`,
    
    climate_analysis: {
      heating_dominant: !isHot,
      cooling_dominant: isHot,
      passive_potential_percent: isHot ? 65 : 55,
      primary_challenges: [
        isHot ? "High solar gain in summer months" : "Heat loss in winter months",
        `Prevailing ${dominantWind} winds require wind protection`,
        "Humidity management during transitional seasons"
      ],
      climate_opportunities: [
        "Natural ventilation effective 45% of year",
        `${isHot ? 'Solar shading' : 'Passive solar heating'} can reduce loads by 30%`,
        "Night cooling potential in summer months"
      ]
    },
    
    design_strategies: [
      {
        id: "DS1",
        category: "orientation",
        title: "Optimize Building Orientation",
        description: `Rotate building to align long axis within 15 degrees of east-west. Position main glazing on south facade to maximize winter solar gain while minimizing summer exposure.`,
        specifications: {
          optimal_orientation: "5-15 degrees east of south",
          long_axis_ratio: "minimum 1.5:1",
          south_glazing_target: "60% of total glazing"
        },
        energy_impact_percent: 15,
        cost_impact_usd_per_m2: 0,
        carbon_reduction_percent: 12,
        leed_credits: ["EA2"],
        priority: "critical",
        implementation_phase: "schematic"
      },
      {
        id: "DS2",
        category: "envelope",
        title: "High-Performance Envelope",
        description: `Design thermally broken envelope with continuous insulation. Target wall U-value of ${isHot ? '0.25' : '0.18'} W/m2K.`,
        specifications: {
          wall_u_value: `${isHot ? '0.25' : '0.18'} W/m2K`,
          roof_u_value: `${isHot ? '0.20' : '0.15'} W/m2K`,
          air_tightness: "3.0 ACH50"
        },
        energy_impact_percent: 25,
        cost_impact_usd_per_m2: 45,
        carbon_reduction_percent: 20,
        leed_credits: ["EA2"],
        priority: "critical",
        implementation_phase: "design_development"
      },
      {
        id: "DS3",
        category: "glazing",
        title: "Climate-Optimized Glazing",
        description: `Select glazing with SHGC of ${isHot ? '0.25' : '0.40'} and U-value below 1.2 W/m2K.`,
        specifications: {
          south_glazing: `SHGC ${isHot ? '0.30' : '0.45'}, U-value 1.1`,
          east_west_glazing: "SHGC 0.25, U-value 1.2",
          vlt_minimum: "50%"
        },
        energy_impact_percent: 18,
        cost_impact_usd_per_m2: 85,
        carbon_reduction_percent: 15,
        leed_credits: ["EA2", "EQ7"],
        priority: "high",
        implementation_phase: "design_development"
      },
      {
        id: "DS4",
        category: "shading",
        title: "External Shading System",
        description: `Install horizontal overhangs on south facade with depth ratio to block summer sun (altitude ${maxSummerAlt.toFixed(0)} deg) while admitting winter sun.`,
        specifications: {
          south_overhang_depth: `${(1/Math.tan(maxSummerAlt * Math.PI / 180)).toFixed(2)}x window height`,
          east_west_fin_spacing: "0.5x projection depth",
          material: "Perforated aluminum"
        },
        energy_impact_percent: 20,
        cost_impact_usd_per_m2: 120,
        carbon_reduction_percent: 18,
        leed_credits: ["EA2", "SS5"],
        priority: "high",
        implementation_phase: "design_development"
      },
      {
        id: "DS5",
        category: "ventilation",
        title: "Natural Ventilation Strategy",
        description: `Design cross-ventilation with inlet openings oriented to capture ${dominantWind} prevailing winds.`,
        specifications: {
          inlet_area: "4% of floor area",
          outlet_area: "6% of floor area",
          stack_height: "minimum 4m"
        },
        energy_impact_percent: 22,
        cost_impact_usd_per_m2: 15,
        carbon_reduction_percent: 20,
        leed_credits: ["EA2", "EQ1"],
        priority: "high",
        implementation_phase: "schematic"
      },
      {
        id: "DS6",
        category: "thermal_mass",
        title: "Thermal Mass Integration",
        description: "Expose 60% of concrete floor slabs to occupied spaces for temperature moderation.",
        specifications: {
          exposed_mass_area: "60% of floor area",
          mass_thickness: "100mm minimum",
          thermal_admittance: ">6 W/m2K"
        },
        energy_impact_percent: 12,
        cost_impact_usd_per_m2: -10,
        carbon_reduction_percent: 8,
        leed_credits: ["EA2"],
        priority: "medium",
        implementation_phase: "design_development"
      },
      {
        id: "DS7",
        category: "renewables",
        title: "Rooftop Photovoltaic System",
        description: `Install PV array at optimal tilt of ${(absLat * 0.9).toFixed(0)} degrees facing ${latitude > 0 ? 'south' : 'north'}.`,
        specifications: {
          array_tilt: `${(absLat * 0.9).toFixed(0)} degrees`,
          capacity_target: "15 kWp per 100m2 roof",
          panel_efficiency: ">20%"
        },
        energy_impact_percent: 35,
        cost_impact_usd_per_m2: 180,
        carbon_reduction_percent: 40,
        leed_credits: ["EA5"],
        priority: "medium",
        implementation_phase: "construction"
      }
    ],
    
    material_recommendations: [
      {
        component: "insulation",
        recommended: isHot ? "Cork" : "Mineral Wool",
        specification: "120mm external, continuous",
        rationale: isHot ? "Carbon-negative with excellent moisture performance" : "Non-combustible with high thermal resistance",
        alternatives: ["Cellulose", "Wood Fiber"]
      },
      {
        component: "glazing",
        recommended: "Solar Control Triple Glazing",
        specification: "6/16Ar/4/16Ar/6 Low-E",
        rationale: `Optimized for ${isHot ? 'cooling load reduction' : 'thermal retention'}`,
        alternatives: ["Electrochromic", "External Blinds + Double"]
      }
    ],
    
    energy_targets: {
      eui_target_kwh_m2: isHot ? 85 : 95,
      heating_load_w_m2: isHot ? 15 : 35,
      cooling_load_w_m2: isHot ? 45 : 25,
      renewable_potential_kwp: 150,
      net_zero_feasibility: (weatherData?.annual_avg_solar || 15) > 14 ? "high" : "medium"
    },
    
    certification_pathway: {
      target: "LEED Gold",
      projected_score: 68,
      key_credits: [
        { id: "EA2", points: 12, strategy: "25% energy improvement through envelope and passive strategies" },
        { id: "EA5", points: 3, strategy: "5% renewable energy from rooftop PV" },
        { id: "EQ7", points: 2, strategy: "75% of spaces with >300 lux daylight" },
        { id: "SS5", points: 2, strategy: "High-albedo roof and shaded hardscape" },
        { id: "WE2", points: 4, strategy: "40% indoor water reduction" }
      ],
      stretch_credits: [
        "EA2 - Push to 35% improvement for 3 additional points",
        "MR1 - LCA optimization for 3 points",
        "IN1 - Innovative bioclimatic strategies for 2 points"
      ]
    },
    
    project_phases: [
      {
        phase: "Schematic Design",
        tasks: [
          { name: "Complete sun path and shadow analysis", responsible: "Consultant", duration_days: 5, priority: "high", dependencies: [] },
          { name: "Develop massing options with orientation study", responsible: "Architect", duration_days: 10, priority: "high", dependencies: [] },
          { name: "Preliminary energy model", responsible: "Engineer", duration_days: 7, priority: "high", dependencies: [] }
        ]
      },
      {
        phase: "Design Development",
        tasks: [
          { name: "Detailed facade design with shading", responsible: "Architect", duration_days: 15, priority: "high", dependencies: [] },
          { name: "Glazing specification and optimization", responsible: "Engineer", duration_days: 10, priority: "high", dependencies: [] },
          { name: "Natural ventilation sizing", responsible: "Engineer", duration_days: 8, priority: "medium", dependencies: [] },
          { name: "LEED documentation - design phase", responsible: "Consultant", duration_days: 12, priority: "medium", dependencies: [] }
        ]
      },
      {
        phase: "Construction Documents",
        tasks: [
          { name: "Envelope detailing and specifications", responsible: "Architect", duration_days: 20, priority: "high", dependencies: [] },
          { name: "MEP coordination for passive systems", responsible: "Engineer", duration_days: 15, priority: "high", dependencies: [] },
          { name: "PV system design", responsible: "Engineer", duration_days: 10, priority: "medium", dependencies: [] }
        ]
      }
    ],
    
    cost_benefit_summary: {
      additional_capital_cost_percent: 8,
      annual_energy_savings_percent: 45,
      simple_payback_years: 6.5,
      lifecycle_savings_20yr: 850000
    },
    
    sun_paths: sunPaths
  }
}

function generateSunPath(latitude, dayOfYear) {
  const positions = []
  const lat = latitude || 32
  const declination = 23.45 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81))
  
  for (let hour = 5; hour <= 20; hour++) {
    const hourAngle = 15 * (hour - 12)
    const latRad = lat * Math.PI / 180
    const decRad = declination * Math.PI / 180
    const hourRad = hourAngle * Math.PI / 180
    
    const sinAlt = Math.sin(latRad) * Math.sin(decRad) + 
                   Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourRad)
    const altitude = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180 / Math.PI
    
    if (altitude > 0) {
      const cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / 
                    (Math.cos(latRad) * Math.cos(altitude * Math.PI / 180) + 0.001)
      let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAz))) * 180 / Math.PI
      if (hourAngle > 0) azimuth = 360 - azimuth
      
      positions.push({
        altitude: Math.round(altitude * 100) / 100,
        azimuth: Math.round(azimuth * 100) / 100,
        hour
      })
    }
  }
  
  return positions
}
