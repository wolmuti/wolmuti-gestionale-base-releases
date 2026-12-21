import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getCompany } from "./lib/repo";
import { appName } from "./i18n";
import { EMPTY_COMPANY, type Company } from "./lib/types";

const Ctx = createContext<{ company: Company; reload: () => void }>({ company: EMPTY_COMPANY, reload: () => {} });

export function CompanyProvider({ children }: { children: ReactNode }) {
  const [company, setCompany] = useState<Company>(EMPTY_COMPANY);
  const reload = () => void getCompany().then(setCompany).catch(console.error);
  useEffect(reload, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--primary", company.colore || "#0f766e");
    document.title = company.denominazione ? `${company.denominazione} - ${appName()}` : `${appName()} BETA · by wolmuti`;
  }, [company]);
  return <Ctx.Provider value={{ company, reload }}>{children}</Ctx.Provider>;
}

export const useCompany = () => useContext(Ctx);
