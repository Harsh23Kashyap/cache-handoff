#include <fstream>
#include <iostream>
#include <string>
#include <vector>
#include <set>
#define merlin_init study_merlin_init
#include "../sources/upstream/libCacheSim/cache/eviction/cpp/merlin.cpp"
#undef merlin_init

static cache_t* make_cache(int capacity, bool lru) {
  auto p=default_common_cache_params();p.cache_size=capacity;p.hashpower=12;p.consider_obj_metadata=false;
  return lru?LRU_init(p,nullptr):study_merlin_init(p,"sketch-scale=8");
}
static void resize_cache(cache_t* cache,int capacity,bool lru){
  cache->cache_size=capacity;
  if(!lru){auto* p=static_cast<eviction::merlin_params_t*>(cache->eviction_params);
    p->filter_limit=std::min<int64_t>(capacity,std::max<int64_t>(1,(long double)p->filter_size_ratio*capacity));
    p->staging_limit=std::min<int64_t>(capacity-p->filter_limit,std::max<int64_t>(1,(long double)p->staging_size_ratio*capacity));
    p->core_limit=capacity-p->filter_limit-p->staging_limit;p->ghost_limit=capacity*p->ghost_size_ratio;
    p->filter->cache_size=p->filter_limit;p->staging->cache_size=p->staging_limit;p->core->cache_size=p->core_limit;p->ghost->cache_size=p->ghost_limit;
  }
  while(cache->get_occupied_byte(cache)>capacity)cache->evict(cache,nullptr);
  if(!lru){adjust_core(cache);adjust_ghost(cache);adjust_guard(cache);}
  assert(cache->get_occupied_byte(cache)<=capacity);
}
int main(int argc,char**argv){
  if(argc!=6){std::cerr<<"trace initial final transition arm\n";return 2;}
  const int initial=std::stoi(argv[2]),final=std::stoi(argv[3]),transition=std::stoi(argv[4]);const std::string arm=argv[5];const bool lru=arm=="lru";
  if(arm!="retain"&&arm!="reset"&&!lru)return 3;
  auto* cache=make_cache(initial,lru);auto* req=new_request();
  // Both Merlin arms reserve an equal sketch sized for the larger capacity.
  if(!lru){auto* p=static_cast<eviction::merlin_params_t*>(cache->eviction_params);minimalIncrementCBF_free(&p->sketch);p->sketch={};minimalIncrementCBF_init(&p->sketch,8*std::max(initial,final),.001);}
  std::ifstream trace(argv[1]);if(!trace)return 4;uint64_t id;int step=0;
  std::cout<<"step,id,hit,before_present,resident,capacity,filter,staging,core,ghost,guard\n";
  while(trace>>id){
    if(step==transition){if(arm=="reset"){cache->cache_free(cache);cache=make_cache(final,false);auto*p=static_cast<eviction::merlin_params_t*>(cache->eviction_params);minimalIncrementCBF_free(&p->sketch);p->sketch={};minimalIncrementCBF_init(&p->sketch,8*std::max(initial,final),.001);}else resize_cache(cache,final,lru);}
    req->obj_id=id;req->obj_size=1;req->clock_time=step;const bool present=cache->find(cache,req,false)!=nullptr;const bool hit=cache->get(cache,req);assert(hit==present);const auto occupied=cache->get_occupied_byte(cache);assert(occupied<=cache->cache_size);assert(occupied==cache->get_n_obj(cache));
    std::cout<<step<<','<<id<<','<<hit<<','<<present<<','<<occupied<<','<<cache->cache_size;
    if(lru)std::cout<<",0,0,"<<occupied<<",0,0\n";
    else{auto*p=static_cast<eviction::merlin_params_t*>(cache->eviction_params);assert(p->filter_limit+p->core_limit+p->staging_limit==(int64_t)cache->cache_size);assert(p->ghost->get_occupied_byte(p->ghost)<=p->ghost_limit);for(int f=0;f<=7;f++)assert(p->frequency_population[f]>=0);std::cout<<','<<p->filter->get_n_obj(p->filter)<<','<<p->staging->get_n_obj(p->staging)<<','<<p->core->get_n_obj(p->core)<<','<<p->ghost->get_n_obj(p->ghost)<<','<<p->guard_freq<<'\n';}
    step++;
  }
  free_request(req);cache->cache_free(cache);return 0;
}
