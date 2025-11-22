import streamlit as st
import pandas as pd
import folium
from folium.plugins import MarkerCluster
from streamlit_folium import folium_static
import requests  # <-- NEW

st.set_page_config(layout="wide")

st.title("Map of European Countries (Loaded from API)")
st.markdown(
    "This map displays country locations loaded dynamically from the "
    "**REST Countries API** instead of an Excel file."
)

# -----------------------------
# 1. Get data from an API
# -----------------------------
@st.cache_data
def load_countries_from_api():
    url = "https://restcountries.com/v3.1/region/europe"  # public API
    response = requests.get(url, timeout=10)
    response.raise_for_status()  # raises error if request failed

    data = response.json()

    # Extract name + lat/lon into a DataFrame
    rows = []
    for country in data:
        name = country.get("name", {}).get("common")
        latlng = country.get("latlng", None)
        if name and latlng and len(latlng) == 2:
            rows.append(
                {
                    "Country": name,
                    "Lat": latlng[0],
                    "Lon": latlng[1],
                }
            )

    df = pd.DataFrame(rows)
    # Optional: sort alphabetically
    df = df.sort_values("Country").reset_index(drop=True)
    return df

try:
    df = load_countries_from_api()
except Exception as e:
    st.error(f"Error loading data from API: {e}")
    st.stop()

# -----------------------------
# 2. Build the map
# -----------------------------
europe_center = [50.0, 10.0]
zoom_level = 3

m = folium.Map(location=europe_center, zoom_start=zoom_level, tiles="cartodbpositron")

marker_cluster = MarkerCluster().add_to(m)

for _, row in df.iterrows():
    country = row["Country"]
    lat = row["Lat"]
    lon = row["Lon"]

    folium.Marker(
        location=[lat, lon],
        tooltip=country,
        icon=folium.Icon(color="green", icon="flag"),
    ).add_to(marker_cluster)

st.subheader("📍 European Country Locations")
folium_static(m, width=900, height=550)

st.subheader("📊 Country Data (Loaded from API)")
st.dataframe(df, use_container_width=True)

