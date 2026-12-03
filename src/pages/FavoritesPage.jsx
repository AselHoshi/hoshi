import ReleaseExplorer from "../components/ReleaseExplorer";

const FavoritesPage = () => (
  <ReleaseExplorer
    title="Избранное"
    description="Сохранённые вами аниме."
    favoritesOnly
  />
);

export default FavoritesPage;
