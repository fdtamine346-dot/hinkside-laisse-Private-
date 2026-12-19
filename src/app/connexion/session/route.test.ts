import { it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";
const {jar,auth}=vi.hoisted(()=>({jar:{get:vi.fn(),set:vi.fn()},auth:vi.fn()}));
vi.mock("next/headers",()=>({cookies:async()=>jar}));
vi.mock("@/lib/account",()=>({enabled:true,prefix:"ts-",auth}));
const run=(mode:string,remember=false)=>POST(new Request("https://example.org/connexion/session",{
 method:"POST",headers:{origin:"https://example.org","content-type":"application/json"},
 body:JSON.stringify({mode,email:"demo@example.org",password:"local-test",remember})
}));
beforeEach(()=>{
 vi.clearAllMocks();
 jar.get.mockReturnValue(undefined);
 auth.mockResolvedValue({user:{email_confirmed_at:"2026"},access_token:"access",refresh_token:"next",expires_in:3600});
});
it("leaves only a session cookie without remember",async()=>{
 await run("login");
 expect(jar.set.mock.calls[0][2].maxAge).toBeUndefined();
 expect(jar.set).toHaveBeenCalledWith("ts-refresh","",expect.objectContaining({maxAge:0}));
});
it("persists and rotates the remembered session without a password",async()=>{
 await run("login",true);
 expect(jar.set).toHaveBeenCalledWith("ts-refresh","next",expect.objectContaining({maxAge:2592000,httpOnly:true}));
 jar.get.mockReturnValue({value:"stored"});
 const res=await run("refresh");
 expect((await res.json()).ok).toBe(true);
 expect(auth).toHaveBeenCalledWith("token?grant_type=refresh_token",{refresh_token:"stored"});
});
it("clears both cookies on logout",async()=>{
 await run("logout");
 for(const name of ["access","refresh"])expect(jar.set).toHaveBeenCalledWith("ts-"+name,"",expect.objectContaining({maxAge:0}));
});
