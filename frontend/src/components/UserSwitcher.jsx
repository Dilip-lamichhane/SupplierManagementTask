import { useUser } from "../context/UserContext";

export default function UserSwitcher() {
  const { activeUser, users, switchUser } = useUser();

  return (
    <div className="user-switcher">
      <label htmlFor="active-user-select">Acting as:</label>
      <select
        id="active-user-select"
        value={activeUser.id}
        onChange={(e) => switchUser(e.target.value)}
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
      <span className="role-badge" aria-label={`Role: ${activeUser.role}`}>
        {activeUser.role}
      </span>
    </div>
  );
}
