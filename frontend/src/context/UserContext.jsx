import { createContext, useContext, useState } from "react";
import { USERS, DEFAULT_USER } from "../constants/users";

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [activeUser, setActiveUser] = useState(DEFAULT_USER);

  function switchUser(userId) {
    const user = USERS.find((u) => u.id === userId);
    if (user) setActiveUser(user);
  }

  return (
    <UserContext.Provider value={{ activeUser, switchUser, users: USERS }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within a UserProvider");
  return ctx;
}
