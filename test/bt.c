#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
// kullanım: bt f.bin i.bin n ncut nq out ; varyantlar sabit
typedef struct{float wo,wd,w25;int cl;int K;}V;
static V vs[]={{1,3.5,1,0,1500},{1,3.5,1,1,1500},{1,2,1,1,1500},{1,1.5,1,1,1500},{1,1,1,1,1500},{1,1,1,0,1500},{1,.5,1,1,1500},{1,3.5,0,0,1500},{1,3.5,0,1,1500}}; // cl=1: 2015 öncesi yok
static float qs(float*a,int n,int k){int l=0,r=n-1;while(l<r){float p=a[(l+r)/2];int i=l,j=r;while(i<=j){while(a[i]<p)i++;while(a[j]>p)j--;if(i<=j){float t=a[i];a[i]=a[j];a[j]=t;i++;j--;}}if(k<=j)r=j;else if(k>=i)l=i;else break;}return a[k];}
int main(int c,char**v){int n=atoi(v[3]),nc=atoi(v[4]),nq=atoi(v[5]),NV=sizeof vs/sizeof*vs;float*F=malloc(20L*n);int*I=malloc(20L*n);
FILE*f=fopen(v[1],"rb");if(fread(F,20,n,f)!=n)return 1;fclose(f);f=fopen(v[2],"rb");if(fread(I,20,n,f)!=n)return 1;fclose(f);
unsigned char*E=malloc(n);float*z=malloc(4L*n);for(int i=0;i<n;i++){int*s=I+5*i;E[i]=(s[1]<s[2]&&s[3]>s[4])|(s[1]>s[2]&&s[3]<s[4])<<1|(s[3]+s[4]>=6)<<2|(s[3]>s[4])<<3|(s[3]==s[4])<<4|(s[3]<s[4])<<5|(s[3]+s[4]>=3)<<6|(s[3]&&s[4])<<7;z[i]=powf(.5f,(I[5*nc]-I[5*i])/365.25f/8);}
double*O=calloc((long)nq*NV*11,8);long st=atoi(v[7])-nc;int n15=0;while(I[5*n15]<16436)n15++;
#pragma omp parallel
{float*d=malloc(4L*nc),*t=malloc(4L*nc);
#pragma omp for schedule(dynamic,8)
for(int q=0;q<nq;q++){int qi=nc+(long)q*st/nq;float*Q=F+5*qi;for(int a=0;a<NV;a++){V x=vs[a];float W=x.wd*x.wd;
 #pragma omp simd
 for(int i=0;i<nc;i++){float*P=F+5*i;float u=P[0]-Q[0],w=P[1]-Q[1],g=P[2]-Q[2],h=P[3]-Q[3],e=(P[4]-Q[4])*x.w25;d[i]=u*u+w*w+W*(g*g+h*h)+e*e+(x.cl&&i<n15?1e9f:0);}
 memcpy(t,d,4L*nc);float r=qs(t,nc,x.K-1);float s=.7f*sqrtf(r);if(s<.004f)s=.004f;float is=1/(2*s*s),lim=12/is;double sw=0,sq=0,T[8]={0};
 for(int i=0;i<nc;i++)if(d[i]<lim){float k=expf(-d[i]*is)*z[i];sw+=k;sq+=k*k;for(int b=0;b<8;b++)if(E[i]>>b&1)T[b]+=k;}
 double*o=O+((long)q*NV+a)*11;o[0]=sw*sw/sq;for(int b=0;b<8;b++)o[1+b]=T[b]/sw;}}}
f=fopen(v[6],"wb");fwrite(O,8,(long)nq*NV*11,f);fclose(f);}
