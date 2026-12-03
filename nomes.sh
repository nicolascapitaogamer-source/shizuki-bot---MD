n() { grep -o "^        case '[^']*'" "$1" | sed "s/.*case '//;s/'$//" | sort -u; }
comm -23 <(n index.js.quebrado_aspas) <(n index.js) > faltando.txt
wc -l faltando.txt
