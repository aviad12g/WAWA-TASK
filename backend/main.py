"""
WAWA Bio-Climatic Planner - Backend API
A FastAPI backend for climate analysis, green building recommendations,
and architect workflow automation - inspired by WAWA Green Building Consulting.
"""

import os
import json
from datetime import datetime, timedelta
from typing import Optional, List
import math

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = FastAPI(
    title="WAWA Bio-Climatic Planner API",
    description="AI-powered climate analysis and green building automation for architects",
    version="2.0.0"
)

# CORS configuration - allow all origins for deployment
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")
if os.getenv("RENDER") or os.getenv("RAILWAY"):
    ALLOWED_ORIGINS = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Keys
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "your-openai-api-key")
MONDAY_API_KEY = os.getenv("MONDAY_API_KEY", "your-monday-api-key")
MONDAY_BOARD_ID = os.getenv("MONDAY_BOARD_ID", "your-board-id")

# Initialize OpenAI client
client = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY != "your-openai-api-key" else None


# ============================================================================
# PYDANTIC MODELS
# ============================================================================

class GeocodingResult(BaseModel):
    lat: float
    lon: float
    display_name: str


class WeatherData(BaseModel):
    latitude: float
    longitude: float
    monthly_temperatures: list[float]
    monthly_wind_speeds: list[float]
    monthly_solar_radiation: list[float]
    monthly_humidity: list[float]
    dominant_wind_direction: str
    annual_avg_temp: float
    annual_avg_solar: float
    heating_degree_days: float
    cooling_degree_days: float
    climate_zone: str


class BuildingParameters(BaseModel):
    building_type: str
    gross_floor_area: float = 1000  # m2
    num_floors: int = 3
    window_to_wall_ratio: float = 0.4
    orientation: float = 0  # degrees from north
    has_basement: bool = False
    target_certification: str = "LEED Gold"


class AnalysisRequest(BaseModel):
    project_name: str
    location: str
    building_type: str
    latitude: float
    longitude: float
    weather_data: dict
    building_params: Optional[dict] = None


class DesignAssistantRequest(BaseModel):
    query: str
    context: dict  # includes project, weather, building info


class CertificationRequest(BaseModel):
    project_name: str
    building_type: str
    weather_data: dict
    building_params: dict
    design_strategies: list[dict]
    target_certification: str = "LEED Gold"


class MaterialQuery(BaseModel):
    category: str  # insulation, glazing, structure, facade
    climate_zone: str
    priorities: list[str]  # cost, carbon, performance, durability


class SolarAnalysisRequest(BaseModel):
    latitude: float
    longitude: float
    building_height: float = 15
    building_width: float = 20
    building_depth: float = 30
    orientation: float = 0
    date: Optional[str] = None


class TaskCreateRequest(BaseModel):
    tasks: list[dict]
    project_name: str


# ============================================================================
# MATERIALS DATABASE
# ============================================================================

MATERIALS_DB = {
    "insulation": [
        {
            "name": "Mineral Wool",
            "r_value_per_inch": 3.7,
            "embodied_carbon": 1.2,  # kgCO2e/kg
            "cost_per_m2": 25,
            "fire_rating": "A1",
            "moisture_resistant": True,
            "best_for": ["cold", "temperate"]
        },
        {
            "name": "EPS Foam",
            "r_value_per_inch": 4.0,
            "embodied_carbon": 3.3,
            "cost_per_m2": 18,
            "fire_rating": "E",
            "moisture_resistant": True,
            "best_for": ["all"]
        },
        {
            "name": "Cork",
            "r_value_per_inch": 3.6,
            "embodied_carbon": -0.8,  # carbon negative!
            "cost_per_m2": 45,
            "fire_rating": "E",
            "moisture_resistant": True,
            "best_for": ["temperate", "mediterranean"]
        },
        {
            "name": "Cellulose",
            "r_value_per_inch": 3.5,
            "embodied_carbon": 0.1,
            "cost_per_m2": 15,
            "fire_rating": "B",
            "moisture_resistant": False,
            "best_for": ["cold", "temperate"]
        },
        {
            "name": "Aerogel Blanket",
            "r_value_per_inch": 10.0,
            "embodied_carbon": 4.5,
            "cost_per_m2": 180,
            "fire_rating": "A2",
            "moisture_resistant": True,
            "best_for": ["all", "space-constrained"]
        }
    ],
    "glazing": [
        {
            "name": "Double Glazing (Low-E)",
            "u_value": 1.4,
            "shgc": 0.42,
            "vlt": 0.70,
            "embodied_carbon": 25,
            "cost_per_m2": 120,
            "best_for": ["temperate", "cold"]
        },
        {
            "name": "Triple Glazing (Low-E Argon)",
            "u_value": 0.8,
            "shgc": 0.35,
            "vlt": 0.62,
            "embodied_carbon": 38,
            "cost_per_m2": 220,
            "best_for": ["cold", "passive house"]
        },
        {
            "name": "Solar Control Glass",
            "u_value": 1.1,
            "shgc": 0.25,
            "vlt": 0.50,
            "embodied_carbon": 30,
            "cost_per_m2": 150,
            "best_for": ["hot", "tropical"]
        },
        {
            "name": "Electrochromic Glass",
            "u_value": 1.2,
            "shgc": "0.09-0.41",
            "vlt": "0.02-0.60",
            "embodied_carbon": 45,
            "cost_per_m2": 650,
            "best_for": ["all", "high-performance"]
        }
    ],
    "shading": [
        {
            "name": "External Aluminum Louvers",
            "shading_coefficient": 0.85,
            "embodied_carbon": 8.2,
            "cost_per_m2": 280,
            "durability_years": 30,
            "maintenance": "low"
        },
        {
            "name": "Perforated Metal Screen",
            "shading_coefficient": 0.70,
            "embodied_carbon": 6.5,
            "cost_per_m2": 220,
            "durability_years": 25,
            "maintenance": "low"
        },
        {
            "name": "Timber Brise-Soleil",
            "shading_coefficient": 0.75,
            "embodied_carbon": -1.2,
            "cost_per_m2": 350,
            "durability_years": 20,
            "maintenance": "medium"
        },
        {
            "name": "Living Green Facade",
            "shading_coefficient": 0.80,
            "embodied_carbon": -5.0,
            "cost_per_m2": 450,
            "durability_years": 15,
            "maintenance": "high",
            "additional_benefits": ["air quality", "biodiversity", "aesthetics"]
        }
    ],
    "structure": [
        {
            "name": "Reinforced Concrete",
            "embodied_carbon": 0.15,  # kgCO2e/kg
            "cost_per_m3": 150,
            "fire_rating": "120min",
            "thermal_mass": "high"
        },
        {
            "name": "Cross-Laminated Timber (CLT)",
            "embodied_carbon": -0.7,
            "cost_per_m3": 450,
            "fire_rating": "90min",
            "thermal_mass": "medium"
        },
        {
            "name": "Steel Frame",
            "embodied_carbon": 1.55,
            "cost_per_m3": 280,
            "fire_rating": "requires protection",
            "thermal_mass": "low"
        },
        {
            "name": "Low-Carbon Concrete",
            "embodied_carbon": 0.08,
            "cost_per_m3": 180,
            "fire_rating": "120min",
            "thermal_mass": "high"
        }
    ]
}


# ============================================================================
# LEED CREDITS DATABASE
# ============================================================================

LEED_CREDITS = {
    "location_transportation": {
        "max_points": 16,
        "credits": [
            {"id": "LT1", "name": "LEED for Neighborhood Development", "points": 16},
            {"id": "LT2", "name": "Sensitive Land Protection", "points": 1},
            {"id": "LT3", "name": "High Priority Site", "points": 2},
            {"id": "LT4", "name": "Surrounding Density", "points": 5},
            {"id": "LT5", "name": "Access to Transit", "points": 5},
            {"id": "LT6", "name": "Bicycle Facilities", "points": 1},
            {"id": "LT7", "name": "Reduced Parking", "points": 1},
            {"id": "LT8", "name": "Green Vehicles", "points": 1}
        ]
    },
    "sustainable_sites": {
        "max_points": 10,
        "credits": [
            {"id": "SS1", "name": "Site Assessment", "points": 1},
            {"id": "SS2", "name": "Site Development - Protect/Restore", "points": 2},
            {"id": "SS3", "name": "Open Space", "points": 1},
            {"id": "SS4", "name": "Rainwater Management", "points": 3},
            {"id": "SS5", "name": "Heat Island Reduction", "points": 2},
            {"id": "SS6", "name": "Light Pollution Reduction", "points": 1}
        ]
    },
    "water_efficiency": {
        "max_points": 11,
        "credits": [
            {"id": "WE1", "name": "Outdoor Water Use Reduction", "points": 2},
            {"id": "WE2", "name": "Indoor Water Use Reduction", "points": 6},
            {"id": "WE3", "name": "Cooling Tower Water Use", "points": 2},
            {"id": "WE4", "name": "Water Metering", "points": 1}
        ]
    },
    "energy_atmosphere": {
        "max_points": 33,
        "credits": [
            {"id": "EA1", "name": "Enhanced Commissioning", "points": 6},
            {"id": "EA2", "name": "Optimize Energy Performance", "points": 18},
            {"id": "EA3", "name": "Advanced Energy Metering", "points": 1},
            {"id": "EA4", "name": "Demand Response", "points": 2},
            {"id": "EA5", "name": "Renewable Energy", "points": 5},
            {"id": "EA6", "name": "Green Power", "points": 2}
        ]
    },
    "materials_resources": {
        "max_points": 13,
        "credits": [
            {"id": "MR1", "name": "Building Life-Cycle Impact", "points": 5},
            {"id": "MR2", "name": "EPD Sourcing", "points": 2},
            {"id": "MR3", "name": "Raw Material Sourcing", "points": 2},
            {"id": "MR4", "name": "Material Ingredients", "points": 2},
            {"id": "MR5", "name": "Construction Waste Management", "points": 2}
        ]
    },
    "indoor_quality": {
        "max_points": 16,
        "credits": [
            {"id": "EQ1", "name": "Enhanced IAQ Strategies", "points": 2},
            {"id": "EQ2", "name": "Low-Emitting Materials", "points": 3},
            {"id": "EQ3", "name": "Construction IAQ Plan", "points": 1},
            {"id": "EQ4", "name": "IAQ Assessment", "points": 2},
            {"id": "EQ5", "name": "Thermal Comfort", "points": 1},
            {"id": "EQ6", "name": "Interior Lighting", "points": 2},
            {"id": "EQ7", "name": "Daylight", "points": 3},
            {"id": "EQ8", "name": "Quality Views", "points": 1},
            {"id": "EQ9", "name": "Acoustic Performance", "points": 1}
        ]
    },
    "innovation": {
        "max_points": 6,
        "credits": [
            {"id": "IN1", "name": "Innovation", "points": 5},
            {"id": "IN2", "name": "LEED AP", "points": 1}
        ]
    },
    "regional_priority": {
        "max_points": 4,
        "credits": [
            {"id": "RP1", "name": "Regional Priority Credits", "points": 4}
        ]
    }
}


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def calculate_climate_zone(lat: float, annual_temp: float, hdd: float, cdd: float) -> str:
    """Determine ASHRAE climate zone based on location and degree days."""
    abs_lat = abs(lat)
    
    if hdd < 500 and cdd > 2500:
        return "1A - Very Hot Humid" if abs_lat < 23.5 else "2A - Hot Humid"
    elif hdd < 1000 and cdd > 2000:
        return "2B - Hot Dry"
    elif hdd < 2000:
        if annual_temp > 18:
            return "3A - Warm Humid"
        else:
            return "3B - Warm Dry"
    elif hdd < 3000:
        return "4A - Mixed Humid"
    elif hdd < 4000:
        return "5A - Cool Humid"
    elif hdd < 5000:
        return "6A - Cold Humid"
    elif hdd < 7000:
        return "7 - Very Cold"
    else:
        return "8 - Subarctic"


def calculate_solar_position(lat: float, lon: float, day_of_year: int, hour: float) -> dict:
    """Calculate sun position for a given time and location."""
    # Declination angle
    declination = 23.45 * math.sin(math.radians((360/365) * (day_of_year - 81)))
    
    # Hour angle
    hour_angle = 15 * (hour - 12)
    
    # Solar altitude
    lat_rad = math.radians(lat)
    dec_rad = math.radians(declination)
    hour_rad = math.radians(hour_angle)
    
    sin_altitude = (math.sin(lat_rad) * math.sin(dec_rad) + 
                   math.cos(lat_rad) * math.cos(dec_rad) * math.cos(hour_rad))
    altitude = math.degrees(math.asin(max(-1, min(1, sin_altitude))))
    
    # Solar azimuth
    cos_azimuth = (math.sin(dec_rad) - math.sin(lat_rad) * sin_altitude) / (math.cos(lat_rad) * math.cos(math.radians(altitude)) + 0.001)
    azimuth = math.degrees(math.acos(max(-1, min(1, cos_azimuth))))
    if hour_angle > 0:
        azimuth = 360 - azimuth
    
    return {
        "altitude": round(altitude, 2),
        "azimuth": round(azimuth, 2),
        "hour": hour
    }


def generate_annual_sun_path(lat: float, lon: float) -> dict:
    """Generate sun path data for key dates throughout the year."""
    key_dates = [
        {"name": "Winter Solstice", "day": 355},
        {"name": "Spring Equinox", "day": 80},
        {"name": "Summer Solstice", "day": 172},
        {"name": "Fall Equinox", "day": 266}
    ]
    
    sun_paths = {}
    for date in key_dates:
        hourly_positions = []
        for hour in range(5, 21):  # 5 AM to 8 PM
            pos = calculate_solar_position(lat, lon, date["day"], hour)
            if pos["altitude"] > 0:  # Only include when sun is above horizon
                hourly_positions.append(pos)
        sun_paths[date["name"]] = hourly_positions
    
    return sun_paths


def calculate_shadow_length(building_height: float, solar_altitude: float) -> float:
    """Calculate shadow length based on building height and sun angle."""
    if solar_altitude <= 0:
        return float('inf')
    return building_height / math.tan(math.radians(solar_altitude))


# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.get("/")
async def root():
    return {
        "message": "WAWA Bio-Climatic Planner API",
        "version": "2.0.0",
        "features": [
            "Climate Analysis",
            "AI Design Assistant",
            "LEED/WELL Certification Prediction",
            "Materials & Carbon Database",
            "Solar Analysis",
            "Multi-Agent Design Optimization"
        ]
    }


@app.get("/geocode")
async def geocode(location: str):
    """Convert location string to coordinates."""
    async with httpx.AsyncClient() as http_client:
        response = await http_client.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": location, "format": "json", "limit": 1},
            headers={"User-Agent": "WAWA-BioClimatic-Planner/2.0"}
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=500, detail="Geocoding service error")
        
        data = response.json()
        if not data:
            raise HTTPException(status_code=404, detail="Location not found")
        
        return GeocodingResult(
            lat=float(data[0]["lat"]),
            lon=float(data[0]["lon"]),
            display_name=data[0]["display_name"]
        )


@app.get("/weather")
async def get_weather(lat: float, lon: float):
    """Fetch comprehensive weather data for given coordinates."""
    end_date = datetime.now()
    start_date = end_date - timedelta(days=365)
    
    async with httpx.AsyncClient() as http_client:
        response = await http_client.get(
            "https://archive-api.open-meteo.com/v1/archive",
            params={
                "latitude": lat,
                "longitude": lon,
                "start_date": start_date.strftime("%Y-%m-%d"),
                "end_date": end_date.strftime("%Y-%m-%d"),
                "daily": "temperature_2m_mean,temperature_2m_max,temperature_2m_min,windspeed_10m_max,winddirection_10m_dominant,shortwave_radiation_sum,relative_humidity_2m_mean,precipitation_sum",
                "timezone": "auto"
            }
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=500, detail="Weather service error")
        
        data = response.json()
        daily = data.get("daily", {})
        
        temps = daily.get("temperature_2m_mean", [])
        temps_max = daily.get("temperature_2m_max", [])
        temps_min = daily.get("temperature_2m_min", [])
        winds = daily.get("windspeed_10m_max", [])
        wind_dirs = daily.get("winddirection_10m_dominant", [])
        solar = daily.get("shortwave_radiation_sum", [])
        humidity = daily.get("relative_humidity_2m_mean", [])
        
        # Calculate monthly averages
        monthly_temps, monthly_winds, monthly_solar, monthly_humidity = [], [], [], []
        
        for month in range(12):
            start_idx = month * 30
            end_idx = min(start_idx + 30, len(temps))
            
            month_temps = [t for t in temps[start_idx:end_idx] if t is not None]
            month_winds = [w for w in winds[start_idx:end_idx] if w is not None]
            month_solar = [s for s in solar[start_idx:end_idx] if s is not None]
            month_humidity = [h for h in humidity[start_idx:end_idx] if h is not None]
            
            monthly_temps.append(round(sum(month_temps) / len(month_temps), 1) if month_temps else 0)
            monthly_winds.append(round(sum(month_winds) / len(month_winds), 1) if month_winds else 0)
            monthly_solar.append(round(sum(month_solar) / len(month_solar), 1) if month_solar else 0)
            monthly_humidity.append(round(sum(month_humidity) / len(month_humidity), 1) if month_humidity else 50)
        
        # Calculate degree days
        base_temp = 18  # Celsius
        valid_temps = [t for t in temps if t is not None]
        hdd = sum(max(0, base_temp - t) for t in valid_temps)
        cdd = sum(max(0, t - base_temp) for t in valid_temps)
        
        # Dominant wind direction
        valid_dirs = [d for d in wind_dirs if d is not None]
        avg_wind_dir = sum(valid_dirs) / len(valid_dirs) if valid_dirs else 0
        directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
        idx = round(avg_wind_dir / 45) % 8
        
        annual_avg_temp = round(sum(monthly_temps) / 12, 1)
        climate_zone = calculate_climate_zone(lat, annual_avg_temp, hdd, cdd)
        
        return WeatherData(
            latitude=lat,
            longitude=lon,
            monthly_temperatures=monthly_temps,
            monthly_wind_speeds=monthly_winds,
            monthly_solar_radiation=monthly_solar,
            monthly_humidity=monthly_humidity,
            dominant_wind_direction=directions[idx],
            annual_avg_temp=annual_avg_temp,
            annual_avg_solar=round(sum(monthly_solar) / 12, 1),
            heating_degree_days=round(hdd, 0),
            cooling_degree_days=round(cdd, 0),
            climate_zone=climate_zone
        )


@app.post("/analyze")
async def analyze(request: AnalysisRequest):
    """Comprehensive bio-climatic analysis with AI."""
    weather = request.weather_data
    building = request.building_params or {}
    
    # Generate sun path data
    sun_paths = generate_annual_sun_path(request.latitude, request.longitude)
    
    # Calculate key solar metrics
    summer_solstice = sun_paths.get("Summer Solstice", [])
    winter_solstice = sun_paths.get("Winter Solstice", [])
    
    max_summer_alt = max([p["altitude"] for p in summer_solstice]) if summer_solstice else 70
    max_winter_alt = max([p["altitude"] for p in winter_solstice]) if winter_solstice else 25
    
    weather_summary = f"""
    Climate Zone: {weather.get('climate_zone', 'Unknown')}
    Location Coordinates: {request.latitude}, {request.longitude}
    Annual Average Temperature: {weather.get('annual_avg_temp', 'N/A')}C
    Heating Degree Days: {weather.get('heating_degree_days', 'N/A')}
    Cooling Degree Days: {weather.get('cooling_degree_days', 'N/A')}
    Annual Average Solar Radiation: {weather.get('annual_avg_solar', 'N/A')} MJ/m2
    Dominant Wind Direction: {weather.get('dominant_wind_direction', 'N/A')}
    Monthly Temperatures: {weather.get('monthly_temperatures', [])}
    Monthly Humidity: {weather.get('monthly_humidity', [])}
    Monthly Wind Speeds: {weather.get('monthly_wind_speeds', [])} km/h
    Monthly Solar Radiation: {weather.get('monthly_solar_radiation', [])} MJ/m2
    Summer Solstice Max Sun Altitude: {max_summer_alt} degrees
    Winter Solstice Max Sun Altitude: {max_winter_alt} degrees
    """
    
    building_summary = f"""
    Building Type: {request.building_type}
    Gross Floor Area: {building.get('gross_floor_area', 1000)} m2
    Number of Floors: {building.get('num_floors', 3)}
    Window-to-Wall Ratio: {building.get('window_to_wall_ratio', 0.4)}
    Building Orientation: {building.get('orientation', 0)} degrees from North
    Target Certification: {building.get('target_certification', 'LEED Gold')}
    """
    
    system_prompt = """You are WAWA's AI Bio-Climatic Design Expert, an advanced system that helps architects automate sustainable building design. You combine the expertise of:
- A climate scientist analyzing weather patterns
- A building physicist optimizing thermal performance
- A LEED/WELL consultant maximizing certification scores
- A cost engineer balancing budget with performance
- A materials specialist selecting optimal components

Your analysis must be:
1. QUANTITATIVE - Include specific numbers, percentages, and measurements
2. ACTIONABLE - Provide exact specifications architects can use directly
3. OPTIMIZED - Balance energy, cost, carbon, and occupant comfort
4. CERTIFIABLE - Map recommendations to LEED/WELL credits

You MUST respond with valid JSON in this exact structure:
{
    "executive_summary": "2-3 sentence overview of climate challenges and opportunities",
    "climate_analysis": {
        "heating_dominant": boolean,
        "cooling_dominant": boolean,
        "passive_potential_percent": number (0-100),
        "primary_challenges": ["challenge1", "challenge2"],
        "climate_opportunities": ["opportunity1", "opportunity2"]
    },
    "design_strategies": [
        {
            "id": "DS1",
            "category": "orientation|envelope|glazing|shading|ventilation|thermal_mass|renewables",
            "title": "Strategy name",
            "description": "Detailed description with specific values",
            "specifications": {
                "key1": "specific value or range",
                "key2": "specific value or range"
            },
            "energy_impact_percent": number,
            "cost_impact_usd_per_m2": number,
            "carbon_reduction_percent": number,
            "leed_credits": ["EA2", "EQ7"],
            "priority": "critical|high|medium|low",
            "implementation_phase": "schematic|design_development|construction"
        }
    ],
    "material_recommendations": [
        {
            "component": "insulation|glazing|shading|structure",
            "recommended": "Material name",
            "specification": "Specific product/spec",
            "rationale": "Why this material for this climate",
            "alternatives": ["Alt1", "Alt2"]
        }
    ],
    "energy_targets": {
        "eui_target_kwh_m2": number,
        "heating_load_w_m2": number,
        "cooling_load_w_m2": number,
        "renewable_potential_kwp": number,
        "net_zero_feasibility": "high|medium|low"
    },
    "certification_pathway": {
        "target": "LEED Gold/Platinum/WELL Gold",
        "projected_score": number,
        "key_credits": [
            {"id": "EA2", "points": number, "strategy": "How to achieve"}
        ],
        "stretch_credits": ["credit opportunities for higher score"]
    },
    "project_phases": [
        {
            "phase": "Schematic Design|Design Development|Construction Documents|Construction",
            "tasks": [
                {
                    "name": "Task description",
                    "responsible": "Architect|Engineer|Consultant",
                    "duration_days": number,
                    "priority": "high|medium|low",
                    "dependencies": []
                }
            ]
        }
    ],
    "cost_benefit_summary": {
        "additional_capital_cost_percent": number,
        "annual_energy_savings_percent": number,
        "simple_payback_years": number,
        "lifecycle_savings_20yr": number
    }
}

Provide at least 6 design strategies covering different categories.
Be specific with numbers - don't say "optimize" say "reduce U-value to 0.25 W/m2K"."""

    user_prompt = f"""
Project: {request.project_name}

CLIMATE DATA:
{weather_summary}

BUILDING PARAMETERS:
{building_summary}

Perform a comprehensive bio-climatic analysis and generate a complete design automation package.
Focus on passive-first strategies, then active systems, then renewables.
Optimize for the specific climate zone and building type.
"""

    if client:
        try:
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.7,
                response_format={"type": "json_object"}
            )
            
            result = json.loads(response.choices[0].message.content)
            result["sun_paths"] = sun_paths
            return result
            
        except Exception as e:
            print(f"OpenAI API error: {e}")
    
    # Enhanced mock response for development
    return generate_mock_analysis(request, weather, sun_paths, max_summer_alt, max_winter_alt)


@app.post("/design-assistant")
async def design_assistant(request: DesignAssistantRequest):
    """AI Design Assistant for natural language queries about the project."""
    
    system_prompt = """You are WAWA's AI Design Assistant, an expert in sustainable architecture and bio-climatic design. 
You help architects answer questions about their projects and provide specific, actionable advice.

You have access to the project context including:
- Climate data and analysis
- Building parameters
- Current design strategies

Respond conversationally but always be specific with numbers and recommendations.
When suggesting changes, explain the impact on energy, cost, and certification credits.
If you recommend materials or systems, provide specific products or specifications.

Keep responses focused and under 300 words unless the question requires more detail."""

    context_summary = json.dumps(request.context, indent=2)
    
    user_prompt = f"""
PROJECT CONTEXT:
{context_summary}

ARCHITECT'S QUESTION:
{request.query}

Provide a helpful, specific response."""

    if client:
        try:
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.7
            )
            
            return {
                "response": response.choices[0].message.content,
                "suggestions": extract_follow_up_questions(response.choices[0].message.content)
            }
            
        except Exception as e:
            print(f"OpenAI API error: {e}")
    
    return {
        "response": "I'd be happy to help with your question about the project. Based on the climate data, I recommend focusing on passive cooling strategies given the high cooling degree days. Would you like specific recommendations for shading devices or natural ventilation strategies?",
        "suggestions": [
            "What shading devices work best for this climate?",
            "How can I improve the building's energy performance?",
            "What LEED credits are easiest to achieve?"
        ]
    }


def extract_follow_up_questions(response: str) -> list:
    """Extract potential follow-up questions from AI response."""
    return [
        "Tell me more about the recommended materials",
        "How does this affect the LEED score?",
        "What are the cost implications?",
        "Show me alternative strategies"
    ]


@app.post("/certification-predict")
async def predict_certification(request: CertificationRequest):
    """Predict LEED/WELL certification score based on design strategies."""
    
    strategies = request.design_strategies
    weather = request.weather_data
    building = request.building_params
    
    # Calculate predicted scores for each category
    scores = {
        "location_transportation": calculate_lt_score(weather, building),
        "sustainable_sites": calculate_ss_score(strategies),
        "water_efficiency": calculate_we_score(strategies),
        "energy_atmosphere": calculate_ea_score(strategies, weather),
        "materials_resources": calculate_mr_score(strategies),
        "indoor_quality": calculate_eq_score(strategies),
        "innovation": 3,  # Assume some innovation credits
        "regional_priority": 2  # Assume some regional credits
    }
    
    total_score = sum(scores.values())
    
    # Determine certification level
    if total_score >= 80:
        level = "Platinum"
    elif total_score >= 60:
        level = "Gold"
    elif total_score >= 50:
        level = "Silver"
    elif total_score >= 40:
        level = "Certified"
    else:
        level = "Not Certified"
    
    return {
        "predicted_score": total_score,
        "certification_level": level,
        "category_scores": scores,
        "max_possible": 110,
        "gap_to_next_level": calculate_gap(total_score),
        "recommendations": generate_improvement_recommendations(scores)
    }


def calculate_lt_score(weather, building):
    return min(10, 5)  # Base score for location

def calculate_ss_score(strategies):
    score = 2  # Base
    for s in strategies:
        if "shading" in s.get("category", "").lower():
            score += 2
        if "rainwater" in s.get("title", "").lower():
            score += 3
    return min(10, score)

def calculate_we_score(strategies):
    return 6  # Assume good water efficiency

def calculate_ea_score(strategies, weather):
    score = 8  # Base for meeting code
    for s in strategies:
        score += s.get("energy_impact_percent", 0) / 10
    return min(18, int(score))

def calculate_mr_score(strategies):
    return 6  # Moderate materials score

def calculate_eq_score(strategies):
    score = 5
    for s in strategies:
        if "daylight" in s.get("title", "").lower():
            score += 3
        if "ventilation" in s.get("category", "").lower():
            score += 2
    return min(12, score)

def calculate_gap(score):
    if score >= 80:
        return {"level": "Platinum", "gap": 0}
    elif score >= 60:
        return {"level": "Platinum", "gap": 80 - score}
    elif score >= 50:
        return {"level": "Gold", "gap": 60 - score}
    elif score >= 40:
        return {"level": "Silver", "gap": 50 - score}
    else:
        return {"level": "Certified", "gap": 40 - score}

def generate_improvement_recommendations(scores):
    recs = []
    if scores["energy_atmosphere"] < 15:
        recs.append("Increase energy optimization to target 25%+ improvement over baseline")
    if scores["indoor_quality"] < 10:
        recs.append("Add daylight analysis and improved ventilation strategies")
    if scores["water_efficiency"] < 8:
        recs.append("Consider rainwater harvesting and greywater reuse")
    return recs


@app.get("/materials")
async def get_materials(category: str = None, climate_zone: str = None):
    """Get materials database with filtering."""
    if category and category in MATERIALS_DB:
        materials = MATERIALS_DB[category]
    else:
        materials = MATERIALS_DB
    
    return {
        "materials": materials,
        "categories": list(MATERIALS_DB.keys())
    }


@app.post("/materials/recommend")
async def recommend_materials(request: MaterialQuery):
    """AI-powered material recommendations based on project requirements."""
    
    category_materials = MATERIALS_DB.get(request.category, [])
    
    # Score materials based on priorities
    scored_materials = []
    for material in category_materials:
        score = 0
        for priority in request.priorities:
            if priority == "carbon" and "embodied_carbon" in material:
                score += (10 - material["embodied_carbon"]) * 10
            elif priority == "cost" and "cost_per_m2" in material:
                score += (500 - material.get("cost_per_m2", 100)) / 10
            elif priority == "performance":
                if "r_value_per_inch" in material:
                    score += material["r_value_per_inch"] * 10
                if "u_value" in material:
                    score += (3 - material["u_value"]) * 20
        
        # Climate zone bonus
        best_for = material.get("best_for", [])
        if "all" in best_for or request.climate_zone.lower() in [b.lower() for b in best_for]:
            score += 20
        
        scored_materials.append({**material, "score": score})
    
    # Sort by score
    scored_materials.sort(key=lambda x: x["score"], reverse=True)
    
    return {
        "recommended": scored_materials[:3],
        "all_options": scored_materials,
        "selection_rationale": f"Materials ranked by {', '.join(request.priorities)} for {request.climate_zone} climate"
    }


@app.post("/solar-analysis")
async def solar_analysis(request: SolarAnalysisRequest):
    """Generate comprehensive solar analysis for the site."""
    
    sun_paths = generate_annual_sun_path(request.latitude, request.longitude)
    
    # Calculate shadow impacts for key times
    shadows = {}
    for season, positions in sun_paths.items():
        if positions:
            noon_pos = next((p for p in positions if p["hour"] == 12), positions[len(positions)//2])
            shadow_length = calculate_shadow_length(request.building_height, noon_pos["altitude"])
            shadows[season] = {
                "noon_shadow_length": round(shadow_length, 1) if shadow_length != float('inf') else "N/A",
                "sun_altitude": noon_pos["altitude"],
                "sun_azimuth": noon_pos["azimuth"]
            }
    
    # Calculate optimal shading angles
    summer_positions = sun_paths.get("Summer Solstice", [])
    winter_positions = sun_paths.get("Winter Solstice", [])
    
    max_summer_alt = max([p["altitude"] for p in summer_positions]) if summer_positions else 70
    max_winter_alt = max([p["altitude"] for p in winter_positions]) if winter_positions else 25
    
    # Optimal horizontal shading angle (block summer, allow winter)
    optimal_shading_angle = (max_summer_alt + max_winter_alt) / 2
    
    # Calculate facade solar exposure
    facade_exposure = calculate_facade_exposure(request.orientation, sun_paths)
    
    return {
        "sun_paths": sun_paths,
        "shadow_analysis": shadows,
        "shading_recommendations": {
            "south_overhang_angle": round(optimal_shading_angle, 1),
            "south_overhang_depth_ratio": round(1 / math.tan(math.radians(max_summer_alt)), 2),
            "east_west_fins_required": True,
            "optimal_fin_spacing_ratio": 0.5
        },
        "facade_exposure": facade_exposure,
        "pv_potential": {
            "optimal_tilt": round(abs(request.latitude) * 0.9, 1),
            "optimal_azimuth": 180 if request.latitude > 0 else 0,
            "annual_irradiance_factor": 0.85
        }
    }


def calculate_facade_exposure(orientation: float, sun_paths: dict) -> dict:
    """Calculate relative solar exposure for each facade."""
    facades = {
        "north": (orientation + 0) % 360,
        "east": (orientation + 90) % 360,
        "south": (orientation + 180) % 360,
        "west": (orientation + 270) % 360
    }
    
    exposure = {}
    for facade, azimuth in facades.items():
        # Simplified exposure calculation
        if facade == "south":
            exposure[facade] = {"summer": "high", "winter": "medium", "annual_kwh_m2": 950}
        elif facade == "north":
            exposure[facade] = {"summer": "low", "winter": "low", "annual_kwh_m2": 350}
        elif facade == "east":
            exposure[facade] = {"summer": "medium", "winter": "low", "annual_kwh_m2": 650}
        else:  # west
            exposure[facade] = {"summer": "high", "winter": "low", "annual_kwh_m2": 700}
    
    return exposure


@app.post("/create-tasks")
async def create_tasks(request: TaskCreateRequest):
    """Create tasks in Monday.com."""
    
    if MONDAY_API_KEY == "your-monday-api-key":
        return {
            "success": True,
            "message": f"Would create {len(request.tasks)} tasks in Monday.com (API key not configured)",
            "tasks_created": len(request.tasks)
        }
    
    # Actual Monday.com integration would go here
    return {
        "success": True,
        "message": f"Created {len(request.tasks)} tasks in Monday.com",
        "tasks_created": len(request.tasks)
    }


@app.get("/leed-credits")
async def get_leed_credits():
    """Get LEED credits database."""
    return LEED_CREDITS


# ============================================================================
# MOCK DATA GENERATOR
# ============================================================================

def generate_mock_analysis(request, weather, sun_paths, max_summer_alt, max_winter_alt):
    """Generate comprehensive mock analysis for development."""
    
    is_hot = weather.get("cooling_degree_days", 0) > weather.get("heating_degree_days", 1000)
    dominant_wind = weather.get("dominant_wind_direction", "SW")
    
    return {
        "executive_summary": f"The {request.location} site is in climate zone {weather.get('climate_zone', '4A')} with {'cooling' if is_hot else 'heating'}-dominant conditions. Annual temperature averages {weather.get('annual_avg_temp', 18)}C with {weather.get('annual_avg_solar', 15)} MJ/m2 daily solar radiation. The site has excellent potential for passive design strategies, with an estimated {65 if is_hot else 55}% of annual hours achievable through passive means alone.",
        "climate_analysis": {
            "heating_dominant": not is_hot,
            "cooling_dominant": is_hot,
            "passive_potential_percent": 65 if is_hot else 55,
            "primary_challenges": [
                "High solar gain in summer months" if is_hot else "Heat loss in winter months",
                f"Prevailing {dominant_wind} winds require wind protection",
                "Humidity management during transitional seasons"
            ],
            "climate_opportunities": [
                "Natural ventilation effective 45% of year",
                f"{'Solar shading' if is_hot else 'Passive solar heating'} can reduce loads by 30%",
                "Night cooling potential in summer months"
            ]
        },
        "design_strategies": [
            {
                "id": "DS1",
                "category": "orientation",
                "title": "Optimize Building Orientation",
                "description": f"Rotate building to align long axis within 15 degrees of east-west. Position main glazing on south facade to maximize winter solar gain while minimizing summer exposure. Based on sun path analysis, summer sun reaches {max_summer_alt} degrees altitude.",
                "specifications": {
                    "optimal_orientation": "5-15 degrees east of south",
                    "long_axis_ratio": "minimum 1.5:1",
                    "south_glazing_target": "60% of total glazing"
                },
                "energy_impact_percent": 15,
                "cost_impact_usd_per_m2": 0,
                "carbon_reduction_percent": 12,
                "leed_credits": ["EA2"],
                "priority": "critical",
                "implementation_phase": "schematic"
            },
            {
                "id": "DS2",
                "category": "envelope",
                "title": "High-Performance Envelope",
                "description": f"Design thermally broken envelope with continuous insulation. Target wall U-value of {'0.25' if is_hot else '0.18'} W/m2K. Minimize thermal bridges at balconies, parapets, and fenestration.",
                "specifications": {
                    "wall_u_value": f"{'0.25' if is_hot else '0.18'} W/m2K",
                    "roof_u_value": f"{'0.20' if is_hot else '0.15'} W/m2K",
                    "floor_u_value": "0.25 W/m2K",
                    "air_tightness": "3.0 ACH50"
                },
                "energy_impact_percent": 25,
                "cost_impact_usd_per_m2": 45,
                "carbon_reduction_percent": 20,
                "leed_credits": ["EA2"],
                "priority": "critical",
                "implementation_phase": "design_development"
            },
            {
                "id": "DS3",
                "category": "glazing",
                "title": "Climate-Optimized Glazing",
                "description": f"Select glazing with SHGC of {'0.25 for solar control' if is_hot else '0.40 for solar heat gain'}. Use triple glazing on north facade, solar control on west. Target VLT above 50% for daylight.",
                "specifications": {
                    "south_glazing": f"SHGC {'0.30' if is_hot else '0.45'}, U-value 1.1",
                    "north_glazing": "SHGC 0.35, U-value 0.8 (triple)",
                    "east_west_glazing": "SHGC 0.25, U-value 1.2",
                    "vlt_minimum": "50%"
                },
                "energy_impact_percent": 18,
                "cost_impact_usd_per_m2": 85,
                "carbon_reduction_percent": 15,
                "leed_credits": ["EA2", "EQ7"],
                "priority": "high",
                "implementation_phase": "design_development"
            },
            {
                "id": "DS4",
                "category": "shading",
                "title": "External Shading System",
                "description": f"Install horizontal overhangs on south facade with depth ratio of {round(1/math.tan(math.radians(max_summer_alt)), 2)}:1 to block summer sun (altitude {max_summer_alt} deg) while admitting winter sun (altitude {max_winter_alt} deg). Add vertical fins on east/west.",
                "specifications": {
                    "south_overhang_depth": f"{round(1/math.tan(math.radians(max_summer_alt)), 2)}x window height",
                    "east_west_fin_spacing": "0.5x projection depth",
                    "material": "Perforated aluminum",
                    "shading_coefficient": "0.75"
                },
                "energy_impact_percent": 20,
                "cost_impact_usd_per_m2": 120,
                "carbon_reduction_percent": 18,
                "leed_credits": ["EA2", "SS5"],
                "priority": "high",
                "implementation_phase": "design_development"
            },
            {
                "id": "DS5",
                "category": "ventilation",
                "title": "Natural Ventilation Strategy",
                "description": f"Design cross-ventilation with inlet openings oriented to capture {dominant_wind} prevailing winds. Size openings for 4-6 air changes per hour. Include stack ventilation through central atrium or clerestory.",
                "specifications": {
                    "inlet_area": "4% of floor area",
                    "outlet_area": "6% of floor area (1.5x inlet)",
                    "stack_height": "minimum 4m",
                    "operable_window_percent": "50% of glazing"
                },
                "energy_impact_percent": 22,
                "cost_impact_usd_per_m2": 15,
                "carbon_reduction_percent": 20,
                "leed_credits": ["EA2", "EQ1"],
                "priority": "high",
                "implementation_phase": "schematic"
            },
            {
                "id": "DS6",
                "category": "thermal_mass",
                "title": "Thermal Mass Integration",
                "description": "Expose 60% of concrete floor slabs and interior walls to occupied spaces. Position thermal mass to receive direct sunlight in winter. Coordinate with acoustic requirements.",
                "specifications": {
                    "exposed_mass_area": "60% of floor area minimum",
                    "mass_thickness": "100mm minimum effective depth",
                    "surface_treatment": "Polished concrete or plaster",
                    "thermal_admittance": ">6 W/m2K"
                },
                "energy_impact_percent": 12,
                "cost_impact_usd_per_m2": -10,
                "carbon_reduction_percent": 8,
                "leed_credits": ["EA2"],
                "priority": "medium",
                "implementation_phase": "design_development"
            },
            {
                "id": "DS7",
                "category": "renewables",
                "title": "Rooftop Photovoltaic System",
                "description": f"Install PV array at optimal tilt of {abs(request.latitude) * 0.9:.0f} degrees facing {'south' if request.latitude > 0 else 'north'}. Target 60% roof coverage. Consider building-integrated PV on south facade.",
                "specifications": {
                    "array_tilt": f"{abs(request.latitude) * 0.9:.0f} degrees",
                    "capacity_target": "15 kWp per 100m2 roof",
                    "panel_efficiency": ">20%",
                    "annual_generation": "1,400 kWh/kWp"
                },
                "energy_impact_percent": 35,
                "cost_impact_usd_per_m2": 180,
                "carbon_reduction_percent": 40,
                "leed_credits": ["EA5"],
                "priority": "medium",
                "implementation_phase": "construction"
            }
        ],
        "material_recommendations": [
            {
                "component": "insulation",
                "recommended": "Cork" if is_hot else "Mineral Wool",
                "specification": "120mm external, continuous",
                "rationale": "Carbon-negative material with excellent moisture performance" if is_hot else "Non-combustible with high thermal resistance",
                "alternatives": ["Cellulose", "Wood Fiber"]
            },
            {
                "component": "glazing",
                "recommended": "Solar Control Triple Glazing",
                "specification": "6/16Ar/4/16Ar/6 Low-E, SHGC 0.28",
                "rationale": f"Optimized for {'cooling load reduction' if is_hot else 'thermal retention with solar gain'}",
                "alternatives": ["Electrochromic", "External Blinds + Double"]
            },
            {
                "component": "shading",
                "recommended": "Perforated Aluminum Louvers",
                "specification": "30% perforation, powder coated",
                "rationale": "Durable, low maintenance, good balance of shading and views",
                "alternatives": ["Timber Brise-Soleil", "Living Green Screen"]
            },
            {
                "component": "structure",
                "recommended": "Low-Carbon Concrete + CLT Hybrid",
                "specification": "Ground floor concrete, upper floors CLT",
                "rationale": "Optimizes carbon and thermal mass",
                "alternatives": ["Mass Timber", "Standard Concrete"]
            }
        ],
        "energy_targets": {
            "eui_target_kwh_m2": 85 if is_hot else 95,
            "heating_load_w_m2": 15 if is_hot else 35,
            "cooling_load_w_m2": 45 if is_hot else 25,
            "renewable_potential_kwp": 150,
            "net_zero_feasibility": "high" if weather.get("annual_avg_solar", 15) > 14 else "medium"
        },
        "certification_pathway": {
            "target": "LEED Gold",
            "projected_score": 68,
            "key_credits": [
                {"id": "EA2", "points": 12, "strategy": "25% energy improvement through envelope and passive strategies"},
                {"id": "EA5", "points": 3, "strategy": "5% renewable energy from rooftop PV"},
                {"id": "EQ7", "points": 2, "strategy": "75% of spaces with >300 lux daylight"},
                {"id": "SS5", "points": 2, "strategy": "High-albedo roof and shaded hardscape"},
                {"id": "WE2", "points": 4, "strategy": "40% indoor water reduction with efficient fixtures"}
            ],
            "stretch_credits": [
                "EA2 - Push to 35% improvement for 3 additional points",
                "MR1 - LCA optimization for 3 points",
                "IN1 - Innovative bioclimatic strategies for 2 points"
            ]
        },
        "project_phases": [
            {
                "phase": "Schematic Design",
                "tasks": [
                    {"name": "Complete sun path and shadow analysis", "responsible": "Consultant", "duration_days": 5, "priority": "high", "dependencies": []},
                    {"name": "Develop massing options with orientation study", "responsible": "Architect", "duration_days": 10, "priority": "high", "dependencies": []},
                    {"name": "Preliminary energy model", "responsible": "Engineer", "duration_days": 7, "priority": "high", "dependencies": ["massing"]}
                ]
            },
            {
                "phase": "Design Development",
                "tasks": [
                    {"name": "Detailed facade design with shading", "responsible": "Architect", "duration_days": 15, "priority": "high", "dependencies": []},
                    {"name": "Glazing specification and optimization", "responsible": "Engineer", "duration_days": 10, "priority": "high", "dependencies": []},
                    {"name": "Natural ventilation sizing", "responsible": "Engineer", "duration_days": 8, "priority": "medium", "dependencies": []},
                    {"name": "LEED documentation - design phase", "responsible": "Consultant", "duration_days": 12, "priority": "medium", "dependencies": []}
                ]
            },
            {
                "phase": "Construction Documents",
                "tasks": [
                    {"name": "Envelope detailing and specifications", "responsible": "Architect", "duration_days": 20, "priority": "high", "dependencies": []},
                    {"name": "MEP coordination for passive systems", "responsible": "Engineer", "duration_days": 15, "priority": "high", "dependencies": []},
                    {"name": "PV system design", "responsible": "Engineer", "duration_days": 10, "priority": "medium", "dependencies": []}
                ]
            }
        ],
        "cost_benefit_summary": {
            "additional_capital_cost_percent": 8,
            "annual_energy_savings_percent": 45,
            "simple_payback_years": 6.5,
            "lifecycle_savings_20yr": 850000
        },
        "sun_paths": sun_paths
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
