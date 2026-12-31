import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getCompany } from "./lib/repo";
import { appTitle } from "./i18n";
import { EMPTY_COMPANY, type Company } from "./lib/types";

const Ctx = createContext<{ company: Company; reload: () => void }>({ company: EMPTY_COMPANY, reload: () => {} });

export function CompanyProvider({ children }: { children: ReactNode }) {
  const [company, setCompany] = useState<Company>(EMPTY_COMPANY);
  const reload = () => void getCompany().then(setCompany).catch(console.error);
  useEffect(reload, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--stampa", company.colore || "#1c74bd");
    document.title = company.denominazione ? `${company.denominazione} - ${appTitle()}` : appTitle();
  }, [company]);
  return <Ctx.Provider value={{ company, reload }}>{children}</Ctx.Provider>;
}

export const useCompany = () => useContext(Ctx);
