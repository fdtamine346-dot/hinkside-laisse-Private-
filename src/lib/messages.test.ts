import {it,expect} from "vitest";
import {translate} from "./messages";
it("localises account controls and leaves names unchanged",()=>{
 expect(translate("Se connecter","en")).toBe("Sign in");
 expect(translate("Mot de passe","es")).toBe("Contraseña");
 expect(translate("Se connecter","fr")).toBe("Se connecter");
 expect(translate("Paris Saint-Germain","en")).toBe("Paris Saint-Germain");
 expect(translate("Saison 2026–27","es")).toBe("Temporada 2026–27");
});
