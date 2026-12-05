"""Complete threshold sensitivity: k=0.5 to 5.0 across all 17 experiments for CNN.
Output: results_adaptive/threshold_k_full.csv + figure
"""
import os, sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F, pandas as pd
from torch.utils.data import DataLoader
from sklearn.metrics import f1_score, confusion_matrix
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(SCRIPT_DIR, '..')))
from sliding_window_dataset import SlidingWindowDataset

device = torch.device('cuda'); M = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT = os.path.join(M, 'results_adaptive'); STRIDE = 15; KS = np.arange(0.5, 5.25, 0.25)

class CNN(nn.Module):
    def __init__(self, nf, ch=(64,32,16), k=7):
        super().__init__()
        ly=[]; ic=nf
        for c in ch: ly.extend([nn.Conv1d(ic,c,k,padding=k//2),nn.BatchNorm1d(c),nn.ReLU(),nn.MaxPool1d(2)]); ic=c
        self.enc=nn.Sequential(*ly); dec=[]; rev=list(reversed(ch))
        for i,c in enumerate(rev[:-1]):
            nx=rev[i+1] if i+1<len(rev) else rev[-1]
            dec.extend([nn.ConvTranspose1d(c,nx,k,2,k//2,1),nn.BatchNorm1d(nx),nn.ReLU()])
        self.dec=nn.Sequential(*dec); self.final=nn.Conv1d(ch[0],nf,k,padding=k//2)
    def forward(self,x):
        T=x.shape[1]; o=self.final(self.dec(self.enc(x.transpose(1,2)))).transpose(1,2)
        if o.shape[1]>T: o=o[:,:T,:]
        elif o.shape[1]<T: o=F.pad(o,(0,0,0,T-o.shape[1]))
        return o

@torch.no_grad()
def ge(l):
    model.eval(); e, lbl = [], []
    for Xb, yb in l:
        r = model(Xb.to(device))
        e.extend(F.mse_loss(r, Xb.to(device), reduction='none').mean(dim=(1,2)).detach().cpu().numpy())
        lbl.extend(yb.numpy())
    return np.array(e), np.array(lbl)

exps=['e1','e2','e3','e4','e5','g1to2','g1to3','g1to4','g2to1','g2to3','g2to4',
      'g3to1','g3to2','g3to4','g4to1','g4to2','g4to3']
all_k=[]

for exp in exps:
    d=np.load(os.path.join(M,'dataset','processed',f'{exp}.npz')); ws=int(d['window_size'])
    Xh=d['X_train'][d['y_train']==0]; yh=d['y_train'][d['y_train']==0]
    Xvh=d['X_val'][d['y_val']==0]; yvh=d['y_val'][d['y_val']==0]
    tr=SlidingWindowDataset(Xh,yh,[(0,len(Xh))],ws,STRIDE)
    v=SlidingWindowDataset(Xvh,yvh,[(0,len(Xvh))],ws,STRIDE)
    te=SlidingWindowDataset(d['X_test'],d['y_test'],d['test_boundaries'],ws,STRIDE)

    # Train
    model=CNN(d['X_train'].shape[1]).to(device)
    tl=DataLoader(tr,32,True); vl=DataLoader(v,32,False)
    opt=torch.optim.Adam(model.parameters(),lr=0.001)
    sched=torch.optim.lr_scheduler.ReduceLROnPlateau(opt,patience=5,factor=0.5)
    bv,bs,pt=float('inf'),None,0
    for ep in range(100):
        model.train()
        for Xb,_ in tl: Xb=Xb.to(device); opt.zero_grad(); loss=F.mse_loss(model(Xb),Xb); loss.backward(); opt.step()
        model.eval()
        ve=[F.mse_loss(model(Xb.to(device)),Xb.to(device),reduction='none').mean(dim=(1,2)).detach().cpu().numpy() for Xb,_ in vl]
        va=np.concatenate(ve).mean(); sched.step(va)
        if va<bv: bv=va; bs={k:v.cpu().clone() for k,v in model.state_dict().items()}; pt=0
        else: pt+=1
        if pt>=10: break
    model.load_state_dict(bs)

    v_errs,_=ge(vl); te_errs,te_lbls=ge(DataLoader(te,32,False))
    y_true=(te_lbls>0).astype(int); vm=v_errs.mean(); vs=v_errs.std()

    for k in KS:
        th=vm+k*vs; pred=(te_errs>th).astype(int); cm=confusion_matrix(y_true,pred)
        all_k.append({'experiment':exp,'k':k,'threshold':th,
            'f1':f1_score(y_true,pred,zero_division=0),
            'fpr':float(cm[0,1]/max(1,cm[0].sum())),
            'fnr':float(cm[1,0]/max(1,cm[1].sum()))})
    print(f'{exp} done ({len(KS)} k values)')

df=pd.DataFrame(all_k); df.to_csv(os.path.join(OUT,'threshold_k_full.csv'),index=False)

# Summary plot
fig,axes=plt.subplots(1,2,figsize=(14,5))
# Aggregate across all exps
agg=df.groupby('k').agg({'f1':['mean','std'],'fpr':['mean','std'],'fnr':['mean','std']}).reset_index()
agg.columns=['k','f1_m','f1_s','fpr_m','fpr_s','fnr_m','fnr_s']

ax=axes[0]
ax.errorbar(agg['k'],agg['f1_m'],yerr=agg['f1_s'],fmt='o-',lw=2,ms=4,label='F1',color='#2ecc71')
ax.errorbar(agg['k'],agg['fpr_m'],yerr=agg['fpr_s'],fmt='s-',lw=2,ms=4,label='FPR',color='#e74c3c')
ax.axvline(3.0,color='black',linestyle='--',alpha=0.5,label='k=3 (default)')
best=agg.loc[agg['f1_m'].idxmax()]
ax.axvline(best['k'],color='green',linestyle=':',alpha=0.5,label=f'Best k={best[\"k\"]:.2f}')
ax.set_xlabel('k (threshold = mean + k*std)'); ax.set_ylabel('Score')
ax.set_title('Threshold Sensitivity (All 17 Experiments)'); ax.legend(); ax.grid(alpha=0.3)

# Per-category (same vs cross)
ax=axes[1]
for cat,label,color in [('e','Same-condition','#2ecc71'),('g','Cross-condition','#e74c3c')]:
    cat_df=df[df['experiment'].str.startswith(cat)]
    ca=cat_df.groupby('k').agg({'f1':'mean','fpr':'mean'}).reset_index()
    ax.plot(ca['k'],ca['f1'],'o-',lw=2,ms=4,label=f'{label} F1',color=color)
    ax.plot(ca['k'],ca['fpr'],'s--',lw=2,ms=4,label=f'{label} FPR',color=color,alpha=0.5)
ax.axvline(3.0,color='black',linestyle='--',alpha=0.5)
ax.set_xlabel('k'); ax.set_ylabel('Score'); ax.set_title('Same vs Cross-Condition')
ax.legend(fontsize=8); ax.grid(alpha=0.3)

plt.tight_layout()
plt.savefig(os.path.join(OUT,'threshold_k_analysis.png'),dpi=150)
print(f'\nBest k overall: {best[\"k\"]:.2f} (F1={best[\"f1_m\"]:.4f})')
print(f'At k=3.0: F1={agg[agg[\"k\"]==3.0][\"f1_m\"].values[0]:.4f} FPR={agg[agg[\"k\"]==3.0][\"fpr_m\"].values[0]:.4f}')
print('Done.')
