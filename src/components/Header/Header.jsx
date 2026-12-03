import { Link, NavLink } from "react-router-dom";
import styles from "./Header.module.css";

const links = [
  { to: "/catalog", label: "Каталог" },
  { to: "/new", label: "Новинки" },
  { to: "/favorites", label: "Избранное" },
];

const Header = () => {
  return (
    <header className={styles.header}>
      <Link className={styles.logo} to="/" aria-label="Hoshi — главная">
        Hoshi
      </Link>
      <nav className={styles.navigation} aria-label="Основная навигация">
        {links.map(({ to, label }) => (
          <NavLink
            className={({ isActive }) =>
              isActive ? `${styles.link} ${styles.active}` : styles.link
            }
            key={to}
            to={to}
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
};

export default Header;
