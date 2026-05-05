import { nextId } from '../hooks/useTerminal';
import type {
  HistoryItem, HistoryItemSeed, InputMode,
  CartItem, Product, UserProfile, PendingOrder,
} from '../types';

const genOrderId = (): string =>
  'TS-' + Date.now().toString(36).toUpperCase() +
  Math.random().toString(36).substring(2, 5).toUpperCase();

interface SpecialInputParams {
  inputMode: InputMode;
  raw: string;
  print: (content: string, type?: HistoryItem['type'], cls?: string) => void;
  printLines: (lines: HistoryItemSeed[]) => void;
  setInputMode: (mode: InputMode) => void;
  addresses: string[];
  cart: CartItem[];
  pendingOrder: PendingOrder | null;
  setPendingOrder: React.Dispatch<React.SetStateAction<PendingOrder | null>>;
  setName: (name: string) => void;
  setPhone: (phone: string) => void;
  addAddress: (addr: string) => void;
  clearCart: () => void;
}

export function handleSpecialInput(p: SpecialInputParams): boolean {
  const { inputMode, raw, print, printLines, setInputMode, addresses, cart, pendingOrder, setPendingOrder, setName, setPhone, addAddress, clearCart } = p;
  switch (inputMode) {
    case 'select_address': {
      print(`  address# ▸ ${raw}`, 'text', 'text-white');
      const idx = parseInt(raw) - 1;
      if (isNaN(idx) || idx < 0 || idx >= addresses.length) {
        print(`  Invalid choice. Enter 1–${addresses.length}.`, 'text', 'text-red');
      } else {
        const a = addresses[idx]!;
        setPendingOrder(prev => ({ ...prev!, address: a }));
        printLines([
          { type:'text', content:`  ✓ Delivering to: ${a}`, cls:'text-amber' },
          { type:'text', content:'' },
          { type:'text', content:'  Enter your UPI ID (e.g. name@upi, phone@paytm):', cls:'text-cyan' },
          { type:'text', content:'' },
        ]);
        setInputMode('upi');
      }
      return true;
    }
    case 'upi': {
      print(`  UPI ID ▸ ${raw}`, 'text', 'text-white');
      const total = cart.reduce((s,i)=>s+i.price*i.qty, 0);
      const orderId = genOrderId();
      const addr = pendingOrder?.address ?? 'N/A';
      setPendingOrder(prev => ({ ...prev!, upiId: raw, total, orderId }));
      setInputMode('confirm_pay');
      printLines([
        { type:'text', content:'' },
        { type:'text', content:'  ╔══════════════════════════════════════════════╗', cls:'text-amber' },
        { type:'text', content:'  ║           UPI PAYMENT REQUEST               ║', cls:'text-amber' },
        { type:'text', content:'  ╠══════════════════════════════════════════════╣', cls:'text-amber' },
        { type:'text', content:`  ║  Order ID:  ${orderId.padEnd(32)}║`, cls:'text-amber' },
        { type:'text', content:`  ║  UPI ID:    ${raw.padEnd(32)}║`, cls:'text-amber' },
        { type:'text', content:`  ║  Amount:    ₹${total.toFixed(2).padEnd(31)}║`, cls:'text-amber' },
        { type:'text', content:`  ║  Ship to:   ${(addr??'N/A').substring(0,32).padEnd(32)}║`, cls:'text-amber' },
        { type:'text', content:'  ╠══════════════════════════════════════════════╣', cls:'text-amber' },
        { type:'text', content:'  ║  A payment request has been sent to your    ║', cls:'text-green' },
        { type:'text', content:'  ║  UPI app. Open your UPI app (GPay/PhonePe/  ║', cls:'text-green' },
        { type:'text', content:'  ║  Paytm) and approve the payment.            ║', cls:'text-green' },
        { type:'text', content:'  ╚══════════════════════════════════════════════╝', cls:'text-amber' },
        { type:'text', content:'' },
        { type:'text', content:'  Type "done" after completing payment, or "cancel" to abort.', cls:'text-cyan' },
        { type:'text', content:'' },
      ]);
      return true;
    }
    case 'confirm_pay': {
      print(`  confirm ▸ ${raw}`, 'text', 'text-white');
      const r = raw.toLowerCase();
      if (r==='done'||r==='yes'||r==='y') {
        printLines([
          { type:'text', content:'' },
          { type:'text', content:'  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', cls:'text-green' },
          { type:'text', content:'  ✓ PAYMENT SUCCESSFUL', cls:'text-green' },
          { type:'text', content:'  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', cls:'text-green' },
          { type:'text', content:`  Order ID:      ${pendingOrder!.orderId}`, cls:'text-amber' },
          { type:'text', content:`  Amount paid:   ₹${pendingOrder!.total.toFixed(2)}`, cls:'text-amber' },
          { type:'text', content:`  UPI ID:        ${pendingOrder!.upiId}`, cls:'text-muted' },
          { type:'text', content:`  Deliver to:    ${pendingOrder!.address??'N/A'}`, cls:'text-muted' },
          { type:'text', content:'  Status:        CONFIRMED', cls:'text-green' },
          { type:'text', content:'' },
          { type:'text', content:'  Your order is being processed. Thank you for shopping!', cls:'text-green' },
          { type:'text', content:'' },
        ]);
        clearCart(); setPendingOrder(null); setInputMode('command');
      } else if (r==='cancel'||r==='no'||r==='n') {
        printLines([
          { type:'text', content:'  ✗ Payment cancelled. Your cart is still intact.', cls:'text-red' },
          { type:'text', content:'' },
        ]);
        setPendingOrder(null); setInputMode('command');
      } else {
        print('  Type "done" to confirm or "cancel" to abort.', 'text', 'text-muted');
      }
      return true;
    }
    case 'profile_name':
      print(`  name ▸ ${raw}`,'text','text-white'); setName(raw);
      print(`  ✓ Display name set to "${raw}"`,'text','text-amber'); setInputMode('command');
      return true;
    case 'profile_phone':
      print(`  phone ▸ ${raw}`,'text','text-white'); setPhone(raw);
      print(`  ✓ Contact number set to "${raw}"`,'text','text-amber'); setInputMode('command');
      return true;
    case 'add_address':
      print(`  address ▸ ${raw}`,'text','text-white'); addAddress(raw);
      print(`  ✓ Address #${addresses.length+1} saved.`,'text','text-amber'); setInputMode('command');
      return true;
    default: return false;
  }
}

interface ExecuteCommandParams {
  raw: string;
  print: (content: string, type?: HistoryItem['type'], cls?: string) => void;
  printLines: (lines: HistoryItemSeed[]) => void;
  setHistory: React.Dispatch<React.SetStateAction<HistoryItem[]>>;
  token: string|null; username: string|null;
  handleLogout: ()=>void; openAuth: (m:'login'|'register')=>void;
  cart: CartItem[]; productCache: Product[];
  fetchProducts: ()=>Promise<Product[]>;
  addToCart: (p:Product)=>number; removeFromCart: (id:string)=>CartItem|null;
  cartTotal: ()=>number; cartItemCount: ()=>number;
  profile: UserProfile; addresses: string[];
  removeAddress: (i:number)=>string|null;
  setInputMode: (m:InputMode)=>void;
  setPendingOrder: React.Dispatch<React.SetStateAction<PendingOrder|null>>;
  clear: ()=>void;
}

export async function executeCommand(p: ExecuteCommandParams): Promise<void> {
  const { raw, print, printLines, setHistory, token, username, handleLogout, openAuth,
    cart, productCache, fetchProducts, addToCart, removeFromCart, cartTotal, cartItemCount,
    profile, addresses, removeAddress, setInputMode, setPendingOrder, clear } = p;
  const [command,...rest] = raw.split(/\s+/);
  const cmd = command!.toLowerCase();

  switch(cmd) {
    case 'help':
      printLines([
        {type:'text',content:''},
        {type:'text',content:'  COMMAND        DESCRIPTION',cls:'text-cyan'},
        {type:'text',content:'  ──────────────────────────────────────────────',cls:'text-muted'},
        {type:'text',content:'  help           Show this help message'},
        {type:'text',content:'  clear          Clear the terminal'},
        {type:'text',content:'  login          Open login portal'},
        {type:'text',content:'  register       Create a new account'},
        {type:'text',content:'  logout         Destroy current session'},
        {type:'text',content:'  whoami         Display current identity'},
        {type:'text',content:'  catalog        Browse marketplace inventory'},
        {type:'text',content:'  buy <id>       Add item to cart'},
        {type:'text',content:'  cart           View your shopping cart'},
        {type:'text',content:'  remove <id>    Remove item from cart'},
        {type:'text',content:'  checkout       Proceed to payment'},
        {type:'text',content:''},
        {type:'text',content:'  PROFILE',cls:'text-cyan'},
        {type:'text',content:'  ──────────────────────────────────────────────',cls:'text-muted'},
        {type:'text',content:'  profile              View your profile'},
        {type:'text',content:'  profile set name     Set display name'},
        {type:'text',content:'  profile set phone    Set contact number'},
        {type:'text',content:'  profile add address  Add delivery address'},
        {type:'text',content:'  profile rm address <#>  Remove address'},
        {type:'text',content:''},
      ]); break;
    case 'clear': clear(); break;
    case 'login':
      token ? print('  Already authenticated. Use "logout" first.','text','text-amber') : openAuth('login'); break;
    case 'register':
      token ? print('  Already authenticated. Use "logout" first.','text','text-amber') : openAuth('register'); break;
    case 'logout': handleLogout(); break;
    case 'whoami':
      token ? printLines([
        {type:'text',content:`  User:   ${username}`,cls:'text-green'},
        {type:'text',content:'  Status: AUTHENTICATED',cls:'text-amber'},
      ]) : print('  guest (unauthenticated)','text','text-muted'); break;
    case 'catalog': {
      print('  Fetching inventory…','text','text-muted');
      try {
        const products = await fetchProducts();
        if (products?.length) {
          const td = { headers:['ID','NAME','PRICE','STOCK'], rows: products.map(p=>[String(p.id),p.name,`₹${p.price.toFixed(2)}`,String(p.stock)]) };
          setHistory(prev=>[...prev,{type:'table' as const,content:td,id:nextId()}]);
        } else print('  Inventory is empty.','text','text-muted');
      } catch { print('  Connection failed. Is the backend running?','text','text-red'); }
      break;
    }
    case 'buy': {
      if(!rest[0]){print('  Usage: buy <product_id>','text','text-red');break;}
      if(!token){print('  Access denied. Authenticate first.','text','text-red');break;}
      let products = productCache;
      if(!products.length){print('  Fetching product info…','text','text-muted');products=await fetchProducts();}
      const product=products.find(p=>String(p.id)===rest[0]||p.id===parseInt(rest[0]!));
      if(!product){print(`  Product "${rest[0]}" not found. Run "catalog".`,'text','text-red');break;}
      const existingIdx=addToCart(product);
      printLines([
        {type:'text',content:`  ✓ Added "${product.name}" to cart — ₹${product.price.toFixed(2)}`,cls:'text-amber'},
        {type:'text',content:`  Cart now has ${cart.length+(existingIdx>=0?0:1)} item(s).`,cls:'text-muted'},
        {type:'text',content:''},
      ]); break;
    }
    case 'cart': {
      if(!cart.length){print('  Your cart is empty. Use "buy <id>".','text','text-muted');break;}
      const total=cartTotal();
      const td={headers:['#','ITEM','QTY','PRICE','SUBTOTAL'],rows:cart.map((item,i)=>[String(i+1),item.name,String(item.qty),`₹${item.price.toFixed(2)}`,`₹${(item.price*item.qty).toFixed(2)}`])};
      setHistory(prev=>[...prev,{type:'table' as const,content:td,id:nextId()}]);
      printLines([
        {type:'text',content:'  ────────────────────────────────────────',cls:'text-muted'},
        {type:'text',content:`  Total: ₹${total.toFixed(2)}`,cls:'text-amber'},
        {type:'text',content:`  Items: ${cartItemCount()}`,cls:'text-muted'},
        {type:'text',content:''},{type:'text',content:'  Type "checkout" to proceed.',cls:'text-green'},{type:'text',content:''},
      ]); break;
    }
    case 'remove': {
      if(!rest[0]){print('  Usage: remove <product_id>','text','text-red');break;}
      const removed=removeFromCart(rest[0]);
      removed ? print(`  ✗ Removed "${removed.name}" from cart.`,'text','text-amber') : print(`  Item "${rest[0]}" is not in your cart.`,'text','text-red');
      break;
    }
    case 'checkout': {
      if(!token){print('  Access denied. Authenticate first.','text','text-red');break;}
      if(!cart.length){print('  Your cart is empty.','text','text-muted');break;}
      const total=cartTotal();
      printLines([{type:'text',content:''},{type:'text',content:'  ┌──────────────────────────────────────────┐',cls:'text-cyan'},{type:'text',content:'  │          CHECKOUT SUMMARY                │',cls:'text-cyan'},{type:'text',content:'  └──────────────────────────────────────────┘',cls:'text-cyan'}]);
      cart.forEach(item=>{const line=`  ${item.name} x${item.qty}`;const price=`₹${(item.price*item.qty).toFixed(2)}`;print(`  ${line.padEnd(36)}${price}`,'text','text-green');});
      printLines([{type:'text',content:'  ──────────────────────────────────────────',cls:'text-muted'},{type:'text',content:`  TOTAL: ₹${total.toFixed(2)}`,cls:'text-amber'},{type:'text',content:''}]);
      if(addresses.length>0){
        printLines([{type:'text',content:'  Select a delivery address:',cls:'text-cyan'},{type:'text',content:''}]);
        addresses.forEach((addr,i)=>print(`    [${i+1}]  ${addr}`,'text','text-green'));
        printLines([{type:'text',content:''},{type:'text',content:`  Enter address number (1-${addresses.length}):`,cls:'text-cyan'},{type:'text',content:''}]);
        setPendingOrder({total}); setInputMode('select_address');
      } else {
        printLines([{type:'text',content:'  ⚠ No delivery addresses saved.',cls:'text-red'},{type:'text',content:'  Use "profile add address" to save addresses.',cls:'text-muted'},{type:'text',content:''},{type:'text',content:'  Payment method: UPI',cls:'text-muted'},{type:'text',content:'  Enter your UPI ID (e.g. name@upi, phone@paytm):',cls:'text-cyan'},{type:'text',content:''}]);
        setPendingOrder({total,address:null}); setInputMode('upi');
      }
      break;
    }
    case 'profile': {
      if(!token){print('  Access denied. Authenticate first.','text','text-red');break;}
      const sub=rest.map(r=>r.toLowerCase()); const subCmd=sub[0]??'';
      if(subCmd==='set'&&sub[1]==='name'){print('  Enter your display name:','text','text-cyan');setInputMode('profile_name');break;}
      if(subCmd==='set'&&sub[1]==='phone'){print('  Enter your contact number:','text','text-cyan');setInputMode('profile_phone');break;}
      if(subCmd==='add'&&sub[1]==='address'){print('  Enter full delivery address (single line):','text','text-cyan');setInputMode('add_address');break;}
      if((subCmd==='rm'||subCmd==='remove')&&sub[1]==='address'){
        const idx=parseInt(sub[2]??'')-1; const removed=removeAddress(idx);
        removed ? print(`  ✗ Removed address: "${removed}"`,'text','text-amber') : print(`  Invalid index. You have ${addresses.length} address(es).`,'text','text-red');
        break;
      }
      printLines([{type:'text',content:''},{type:'text',content:'  ┌──────────────────────────────────────────┐',cls:'text-cyan'},{type:'text',content:'  │            USER PROFILE                  │',cls:'text-cyan'},{type:'text',content:'  └──────────────────────────────────────────┘',cls:'text-cyan'},{type:'text',content:`  Username:  ${username}`,cls:'text-green'},{type:'text',content:`  Name:      ${profile.name||'(not set)'}`,cls:profile.name?'text-green':'text-muted'},{type:'text',content:`  Phone:     ${profile.phone||'(not set)'}`,cls:profile.phone?'text-green':'text-muted'},{type:'text',content:''}]);
      addresses.length>0 ? (print('  Saved Addresses:','text','text-cyan'), addresses.forEach((a,i)=>print(`    [${i+1}]  ${a}`,'text','text-green'))) : print('  Addresses:  (none saved)','text','text-muted');
      printLines([{type:'text',content:''},{type:'text',content:'  Edit with: profile set name | profile set phone | profile add address',cls:'text-muted'},{type:'text',content:''}]);
      break;
    }
    default: print(`  zsh: command not found: ${cmd}`,'text','text-red');
  }
}
