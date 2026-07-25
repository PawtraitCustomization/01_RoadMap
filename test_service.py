import logging
from backend.services.map_service import calculate_route_durations

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
    points = ["首都机场T3", "故宫"]
    results = calculate_route_durations(points)
    print(results)
