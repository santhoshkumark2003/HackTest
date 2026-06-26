import RouteCard   from './cards/RouteCard.jsx';
import WeatherCard from './cards/WeatherCard.jsx';
import StayCard    from './cards/StayCard.jsx';
import FoodCard    from './cards/FoodCard.jsx';
import BudgetCard  from './cards/BudgetCard.jsx';
import SafetyCard  from './cards/SafetyCard.jsx';

export default function ResultsGrid({ cards, budget, mode, tripInfo }) {
  const { route, weather, stay, food, budget: budgetData, safety } = cards;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-8">
      <RouteCard
        data={route.data}
        loading={route.loading}
        error={route.error}
      />
      <WeatherCard
        data={weather.data}
        loading={weather.loading}
        error={weather.error}
      />
      <StayCard
        data={stay.data}
        loading={stay.loading}
        error={stay.error}
        stayBudget={budgetData.data?.stay}
        days={tripInfo?.days}
      />
      <FoodCard
        data={food.data}
        loading={food.loading}
        error={food.error}
      />
      <BudgetCard
        data={budgetData.data}
        loading={budgetData.loading}
        error={budgetData.error}
        budget={budget}
        mode={mode}
      />
      <SafetyCard
        data={safety.data}
        loading={safety.loading}
        error={safety.error}
        tripInfo={tripInfo}
      />
    </div>
  );
}
