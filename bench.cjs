const {pbkdf2Sync}=require('node:crypto')
for(let i=0;i<5;i++)pbkdf2Sync('NEXORA','benchmark',400000,32,'sha256')
