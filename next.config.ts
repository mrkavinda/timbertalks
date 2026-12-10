import type {NextConfig} from "next";
const config:NextConfig={poweredByHeader:false,outputFileTracingRoot:process.cwd(),async headers(){return [{source:"/api/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]},{source:"/admin/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]}]}};
export default config;
